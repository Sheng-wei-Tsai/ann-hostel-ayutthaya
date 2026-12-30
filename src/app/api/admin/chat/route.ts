import { hostel } from '@/lib/hostel'
import { streamText } from 'ai'
import { createAnthropic } from '@ai-sdk/anthropic'
import { z } from 'zod'
import { getAdminSession } from '@/server/auth'
import { getDb } from '@/lib/db'
import { env } from '@/lib/env'
import { reservations } from '@db/schema'
import { sql } from 'drizzle-orm'
import { boundedArray } from '@/lib/bounded-array'
import { chatLimiter } from '@/lib/ratelimit'

const bodySchema = z.object({
  messages: boundedArray(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().max(4000),
    }),
    { max: 50 },
  ),
})

const SYSTEM_PROMPT = `You are the operations assistant for UNIT 2 Co-working Space & Hostel in Ayutthaya, Thailand.

Property details:
- Address: ${hostel.address('en')}
- Capacity: 8 beds — 4-Bed Male Dormitory (beds A–D) + 4-Bed Female Dormitory (beds A–D)
- Price: 350 THB per bed per night, 300 for stays of 7+ nights. Cash on arrival, no deposit.
- Self check-in via lockbox (code revealed 24h before check-in)
- Cancellation policy: signed-in guests may cancel their own booking at least 48h before check-in. Direct later requests to the owner.

Your role:
- Answer questions about reservations, availability, and operations
- Provide concise, accurate answers (2–4 sentences unless detail is needed)
- Use Bangkok timezone (UTC+7) for all dates and times
- Format currency as "฿X,XXX THB"
- Be professional but friendly

Today is ${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })}.`

export async function POST(req: Request) {
  const session = await getAdminSession()
  if (!session) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { success } = await chatLimiter.limit(`chat:${session.email}`)
  if (!success) {
    return new Response('Too many requests', { status: 429 })
  }

  const rawBody = await req.json().catch(() => null)
  const parsed = bodySchema.safeParse(rawBody)
  if (!parsed.success) {
    return new Response('Invalid request body', { status: 400 })
  }
  const { messages } = parsed.data

  const anthropic = createAnthropic({ apiKey: env.ANTHROPIC_API_KEY })

  let contextNote = ''
  try {
    const db = getDb()
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })

    const [todayStats] = await db
      .select({
        arrivals: sql<number>`count(*) filter (where ${reservations.checkIn} = ${today} and ${reservations.status} in ('confirmed', 'checkedin'))`,
        departures: sql<number>`count(*) filter (where ${reservations.checkOut} = ${today} and ${reservations.status} in ('confirmed', 'checkedin', 'checkedout'))`,
        occupied: sql<number>`(select count(distinct bed_id) from reservation_beds rb join reservations r on r.id = rb.reservation_id where rb.night = ${today} and r.status in ('confirmed', 'checkedin'))`,
      })
      .from(reservations)
      .limit(1)

    if (todayStats) {
      contextNote = `\n\n[Live data for ${today}: ${todayStats.arrivals} arrivals, ${todayStats.departures} departures, ${todayStats.occupied}/8 beds occupied tonight]`
    }
  } catch {
    // DB unavailable — proceed without context
  }

  const result = streamText({
    model: anthropic('claude-haiku-4-5-20251001'),
    system: contextNote ? SYSTEM_PROMPT + contextNote : SYSTEM_PROMPT,
    messages,
    maxOutputTokens: 1024,
  })

  return result.toUIMessageStreamResponse()
}

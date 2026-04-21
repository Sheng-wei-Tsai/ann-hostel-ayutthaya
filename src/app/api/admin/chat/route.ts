import { streamText } from 'ai'
import { createAnthropic } from '@ai-sdk/anthropic'
import { getAdminSession } from '@/server/auth'
import { getDb } from '@/lib/db'
import { reservations, guests, reservationBeds } from '@db/schema'
import { eq, and, gte, lte, inArray, sql } from 'drizzle-orm'

const SYSTEM_PROMPT = `You are the operations assistant for UNIT 2 Co-working Space & Hostel in Ayutthaya, Thailand.

Property details:
- Address: 77/5, Ho Ratthanachai, Ayutthaya 13000, Thailand
- Capacity: 8 beds — 4-Bed Male Dormitory (beds A–D) + 4-Bed Female Dormitory (beds A–D)
- Price: 350 THB per person per night
- Self check-in via lockbox (code revealed 24h before check-in)
- Cancellation policy: full refund if cancelled >48h before check-in; non-refundable within 48h

Your role:
- Answer questions about reservations, availability, and operations
- Provide concise, accurate answers (2–4 sentences unless detail is needed)
- Use Bangkok timezone (UTC+7) for all dates and times
- Format currency as "฿X,XXX THB"
- Be professional but friendly

Today is ${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })}.`

export async function POST(req: Request) {
  // Auth gate — only signed-in admins can use this endpoint
  const session = await getAdminSession()
  if (!session) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { messages } = await req.json()

  const anthropic = createAnthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  })

  // Optionally enrich the last user message with live DB context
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

  const systemWithContext = contextNote
    ? SYSTEM_PROMPT + contextNote
    : SYSTEM_PROMPT

  const result = await streamText({
    model: anthropic('claude-haiku-4-5-20251001'),
    system: systemWithContext,
    messages,
    maxTokens: 1024,
  })

  return result.toDataStreamResponse()
}

// Google Events via SerpApi — aggregates events Google surfaces (Eventpop, Ticketmaster,
// Facebook, ThaiTicketMajor, local Thai sites), giving the best Ayutthaya/Bangkok coverage
// of any single free source. Free tier: 100 searches/month (cached repeats are free).
// https://serpapi.com/google-events-api
//
// Falls back to the static Thai festival calendar when SERPAPI_KEY is absent or a call fails.

import type { ParsedEvent } from '@/lib/ticketmaster'
import { getStaticFestivalFallback } from '@/lib/ticketmaster'
import { logger } from '@/lib/logger'

const SERPAPI_BASE = 'https://serpapi.com/search.json'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

// Queries run per cron pass. Kept small (2) to stay well inside the 100/month free tier
// at the daily cron cadence (~60 searches/month).
// 3 queries/day = ~90 SerpApi calls/month — inside the free 100/month quota.
// Two fixed local queries + one slot rotating by UTC date for category breadth.
const FIXED_QUERIES = ['Events in Ayutthaya, Thailand', 'Events in Bangkok, Thailand this week']
const ROTATING_QUERIES = [
  'Concerts in Bangkok, Thailand',
  'Festivals in Thailand this month',
  'Art exhibitions in Bangkok, Thailand',
  'Night markets and food events in Bangkok',
]

export function serpApiQueries(now: Date): string[] {
  const dayIndex = Math.floor(now.getTime() / 86_400_000)
  const rotating = ROTATING_QUERIES[dayIndex % ROTATING_QUERIES.length] ?? ROTATING_QUERIES[0]!
  return [...FIXED_QUERIES, rotating]
}

// ─── Raw API types (SerpApi google_events `events_results[]`) ───────────────────

export interface RawGoogleEvent {
  title: string
  date?: { start_date?: string; when?: string }
  address?: string[]
  link?: string
  description?: string
  ticket_info?: { source?: string; link?: string; link_type?: string }[]
  venue?: { name?: string; rating?: number; reviews?: number; link?: string }
  thumbnail?: string
  image?: string
}

interface GoogleEventsResponse {
  events_results?: RawGoogleEvent[]
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
}

// ─── Date parsing ───────────────────────────────────────────────────────────────
// Google event dates carry no year (e.g. "Dec 12", "Sat, Dec 6", "Dec 5 – 7").
// Attach the current year, rolling to next year when the date already passed.

export function parseGoogleEventDate(startDate: string, now: Date = new Date()): Date | null {
  const raw = startDate.trim().toLowerCase()
  if (!raw) return null

  if (raw.includes('today')) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0)
  }
  if (raw.includes('tomorrow')) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0)
  }

  // Drop a leading weekday ("sat, ") and take the first token of any range.
  const head = raw.replace(/^[a-z]{3},\s*/, '').split(/[–-]/)[0]!.trim()
  const m = head.match(/([a-z]{3})\w*\s+(\d{1,2})/)
  if (!m) return null

  const month = MONTHS[m[1]!]
  const day = Number(m[2])
  if (month === undefined || !day) return null

  let date = new Date(now.getFullYear(), month, day, 12, 0, 0)
  // More than a day in the past → it's next year's occurrence.
  if (date.getTime() < now.getTime() - 24 * 60 * 60 * 1000) {
    date = new Date(now.getFullYear() + 1, month, day, 12, 0, 0)
  }
  return date
}

// Stable id (djb2 → base36) so re-fetched events upsert instead of duplicating.
function stableId(input: string): string {
  let hash = 5381
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) | 0
  }
  return `ge_${(hash >>> 0).toString(36)}`
}

function pickCity(address?: string[]): string {
  const joined = (address ?? []).join(', ').toLowerCase()
  if (joined.includes('ayutthaya')) return 'Ayutthaya'
  return 'Bangkok'
}

// ─── Parser ───────────────────────────────────────────────────────────────────

export function parseGoogleEvent(raw: RawGoogleEvent, now: Date = new Date()): ParsedEvent | null {
  if (!raw.title) return null

  const eventDate = parseGoogleEventDate(raw.date?.start_date ?? '', now)
  if (!eventDate) return null

  const fetchedAt = now
  const expiresAt = new Date(now.getTime() + CACHE_TTL_MS)

  const venue = raw.venue?.name ?? raw.address?.[0] ?? ''
  const ticketUrl = raw.ticket_info?.[0]?.link ?? raw.link ?? 'https://www.google.com/events'

  return {
    externalId: stableId(`${raw.title}|${raw.date?.start_date ?? ''}|${venue}`),
    title: raw.title,
    venue,
    city: pickCity(raw.address),
    eventDate,
    imageUrl: raw.image ?? raw.thumbnail ?? null,
    ticketUrl,
    priceMin: null, // Google Events does not expose ticket prices
    genre: null, // no category field; Wikimedia backfill keys off title/city
    fetchedAt,
    expiresAt,
  }
}

// ─── Fetch from SerpApi ─────────────────────────────────────────────────────────

async function fetchQuery(apiKey: string, q: string): Promise<RawGoogleEvent[]> {
  const url = new URL(SERPAPI_BASE)
  url.searchParams.set('engine', 'google_events')
  url.searchParams.set('q', q)
  url.searchParams.set('gl', 'th')
  url.searchParams.set('hl', 'en')
  url.searchParams.set('api_key', apiKey)

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    next: { revalidate: 0 },
  })

  if (!res.ok) {
    logger.error('google_events.api_error', { status: res.status, q })
    return []
  }

  const body = (await res.json()) as GoogleEventsResponse
  return body.events_results ?? []
}

export async function fetchGoogleEvents(): Promise<ParsedEvent[]> {
  const apiKey = process.env.SERPAPI_KEY
  if (!apiKey) {
    logger.info('google_events.no_api_key — using static festival fallback')
    return getStaticFestivalFallback()
  }

  try {
    const now = new Date()
    const batches = await Promise.all(serpApiQueries(now).map((q) => fetchQuery(apiKey, q)))

    // De-duplicate by externalId across queries (Bangkok/Ayutthaya overlap).
    const byId = new Map<string, ParsedEvent>()
    for (const raw of batches.flat()) {
      const parsed = parseGoogleEvent(raw, now)
      if (parsed) byId.set(parsed.externalId, parsed)
    }

    const events = [...byId.values()]
    if (events.length === 0) {
      logger.info('google_events.empty — using static festival fallback')
      return getStaticFestivalFallback()
    }
    return events
  } catch (err) {
    logger.error('google_events.fetch_error', { error: String(err) })
    return getStaticFestivalFallback()
  }
}

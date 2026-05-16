// AllEvents.in — global city-events platform with Bangkok/Thailand coverage.
// API key: signup at https://allevents.in/api — free tier available.
// Returns null (graceful degradation) when ALLEVENTS_API_KEY is absent.

import type { ParsedEvent } from '@/lib/ticketmaster'
import { logger } from '@/lib/logger'

const AE_BASE = 'https://allevents.in/api'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

// ─── Raw API types ─────────────────────────────────────────────────────────────

interface AllEventsEvent {
  event_id?: string
  id?: string
  event_name?: string
  name?: string
  start_time?: string        // Unix timestamp or ISO string
  end_time?: string
  venue_name?: string
  venue?: { name?: string; city?: string }
  city?: string
  photo?: string             // Cover photo URL
  cover_photo?: string
  thumbnail?: string
  event_url?: string
  url?: string
  min_ticket_price?: number
  is_free?: boolean
  category_name?: string
  category?: string
}

interface AllEventsResponse {
  events?: AllEventsEvent[]
  data?: AllEventsEvent[]
  result?: AllEventsEvent[]
}

// ─── Genre mapping ────────────────────────────────────────────────────────────

function mapAeGenre(cat?: string): string | null {
  if (!cat) return null
  const c = cat.toLowerCase()
  if (c.includes('music') || c.includes('concert')) return 'Concerts'
  if (c.includes('festival')) return 'Festivals'
  if (c.includes('food') || c.includes('drink')) return 'Food'
  if (c.includes('sport') || c.includes('fitness')) return 'Sports'
  if (c.includes('art') || c.includes('culture') || c.includes('exhibit')) return 'Cultural'
  if (c.includes('market') || c.includes('bazaar')) return 'Market'
  return null
}

function pickImage(e: AllEventsEvent): string | null {
  return e.photo ?? e.cover_photo ?? e.thumbnail ?? null
}

function parseDate(raw?: string): Date | null {
  if (!raw) return null
  // Handle Unix timestamps
  const asNum = Number(raw)
  if (!isNaN(asNum) && asNum > 1e9) return new Date(asNum * 1000)
  const d = new Date(raw)
  return isNaN(d.getTime()) ? null : d
}

// ─── Parse a single AllEvents.in event ───────────────────────────────────────

function parseAllEventsEvent(raw: AllEventsEvent): ParsedEvent | null {
  const id = raw.event_id ?? raw.id
  const title = raw.event_name ?? raw.name
  if (!id || !title) return null

  const eventDate = parseDate(raw.start_time)
  if (!eventDate) return null

  const now = new Date()
  const fetchedAt = now
  const expiresAt = new Date(now.getTime() + CACHE_TTL_MS)

  const venue = raw.venue_name ?? raw.venue?.name ?? ''
  const city = raw.city ?? raw.venue?.city ?? 'Bangkok'

  return {
    externalId: `ae_${id}`,
    title,
    venue,
    city,
    eventDate,
    imageUrl: pickImage(raw),
    ticketUrl: raw.event_url ?? raw.url ?? `https://allevents.in`,
    priceMin: raw.is_free ? 0 : (raw.min_ticket_price ?? null),
    genre: mapAeGenre(raw.category_name ?? raw.category),
    fetchedAt,
    expiresAt,
  }
}

// ─── Fetch from AllEvents.in ──────────────────────────────────────────────────

export async function fetchAllEventsEvents(): Promise<ParsedEvent[] | null> {
  const apiKey = process.env.ALLEVENTS_API_KEY
  if (!apiKey) return null

  try {
    // AllEvents.in city-based event list endpoint
    const url = new URL(`${AE_BASE}/list-events/`)
    url.searchParams.set('city', 'Bangkok')
    url.searchParams.set('type', 'events')
    url.searchParams.set('format', 'json')
    url.searchParams.set('page', '1')
    url.searchParams.set('size', '50')

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      logger.error('allevents.api_error', { status: res.status, statusText: res.statusText })
      return null
    }

    const body = (await res.json()) as AllEventsResponse
    const rawEvents = body.events ?? body.data ?? body.result ?? []

    const parsed: ParsedEvent[] = []
    for (const raw of rawEvents) {
      const p = parseAllEventsEvent(raw)
      if (p) parsed.push(p)
    }

    return parsed
  } catch (err) {
    logger.error('allevents.fetch_failed', { error: String(err) })
    return null
  }
}

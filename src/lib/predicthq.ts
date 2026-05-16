// PredictHQ — global event intelligence, free tier (1000 calls/month).
// Signup: https://predicthq.com — free API key required.
// Returns null (graceful degradation) when PREDICTHQ_API_KEY is absent.
// Note: free tier does not include images; caller should use wikimedia-image fallback.

import type { ParsedEvent } from '@/lib/ticketmaster'
import { logger } from '@/lib/logger'

const PHQ_BASE = 'https://api.predicthq.com/v1'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

// ─── Raw API types ─────────────────────────────────────────────────────────────

interface PhqEntity {
  name?: string
  type?: string
  formatted_address?: string
  entity_id?: string
}

interface PhqEvent {
  id: string
  title: string
  category: string
  labels?: string[]
  country: string
  location?: [number, number] // [longitude, latitude]
  start: string         // ISO 8601
  end?: string
  timezone?: string
  rank?: number
  local_rank?: number
  entities?: PhqEntity[]
  description?: string
  private?: boolean
}

interface PhqResponse {
  count?: number
  results?: PhqEvent[]
  next?: string
}

// ─── Category mapping ─────────────────────────────────────────────────────────

const PHQ_GENRE_MAP: Record<string, string> = {
  festivals: 'Festivals',
  concerts: 'Concerts',
  sports: 'Sports',
  'community-arts': 'Cultural',
  'performing-arts': 'Performing Arts',
  conferences: 'Conferences',
  expos: 'Expo',
  'public-holidays': 'Holiday',
  'school-holidays': 'Holiday',
  academic: 'Academic',
  'daylight-savings': 'Holiday',
  'observances': 'Cultural',
  politics: 'Politics',
  'severe-weather': 'Weather',
}

function mapPhqGenre(category: string): string {
  return PHQ_GENRE_MAP[category] ?? category
}

// Find the best venue entity from entities list
function pickVenue(entities?: PhqEntity[]): { name: string; city: string } {
  const venue = entities?.find(e => e.type === 'venue' || e.type === 'airport')
  if (venue?.name) {
    const parts = venue.formatted_address?.split(',') ?? []
    const city = parts[1]?.trim() ?? parts[0]?.trim() ?? 'Bangkok'
    return { name: venue.name, city }
  }
  return { name: '', city: 'Bangkok' }
}

// ─── Parse a PredictHQ event into cachedEvents insert shape ──────────────────

function parsePredictHqEvent(raw: PhqEvent): ParsedEvent | null {
  if (!raw.id || !raw.title || !raw.start) return null

  const eventDate = new Date(raw.start)
  if (isNaN(eventDate.getTime())) return null

  const now = new Date()
  const fetchedAt = now
  const expiresAt = new Date(now.getTime() + CACHE_TTL_MS)

  const { name: venue, city } = pickVenue(raw.entities)

  return {
    externalId: `phq_${raw.id}`,
    title: raw.title,
    venue,
    city,
    eventDate,
    imageUrl: null, // PredictHQ free tier has no images — Wikimedia fallback applies
    ticketUrl: `https://predicthq.com/events/${raw.id}`,
    priceMin: null,
    genre: mapPhqGenre(raw.category),
    fetchedAt,
    expiresAt,
  }
}

// ─── Fetch from PredictHQ API ─────────────────────────────────────────────────

export async function fetchPredictHqEvents(): Promise<ParsedEvent[] | null> {
  const apiKey = process.env.PREDICTHQ_API_KEY
  if (!apiKey) return null

  try {
    const now = new Date()
    const start = now.toISOString().split('T')[0] ?? now.toISOString().substring(0, 10)

    const url = new URL(`${PHQ_BASE}/events/`)
    url.searchParams.set('country', 'TH')
    url.searchParams.set('category', 'festivals,concerts,sports,community-arts,performing-arts,conferences,expos,school-holidays,public-holidays')
    url.searchParams.set('active.gte', start)
    url.searchParams.set('sort', 'start')
    url.searchParams.set('limit', '100')
    url.searchParams.set('state', 'active,predicted')

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      logger.error('predicthq.api_error', { status: res.status, statusText: res.statusText })
      return null
    }

    const body = (await res.json()) as PhqResponse
    const rawEvents = body.results ?? []

    const parsed: ParsedEvent[] = []
    for (const raw of rawEvents) {
      const p = parsePredictHqEvent(raw)
      if (p) parsed.push(p)
    }

    return parsed
  } catch (err) {
    logger.error('predicthq.fetch_failed', { error: String(err) })
    return null
  }
}

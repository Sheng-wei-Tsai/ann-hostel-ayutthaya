// Eventpop API client — Thailand's largest event platform (eventpop.me)
// Fetches upcoming events near Bangkok/Ayutthaya.
// Returns null (graceful degradation) when EVENTPOP_API_KEY is absent.

import type { NewCuratedEvent } from '@db/schema'
import { logger } from '@/lib/logger'

const EVENTPOP_BASE = 'https://www.eventpop.me/api/public'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

// ─── Types from Eventpop API ──────────────────────────────────────────────────

interface EventpopEvent {
  id: number
  title: string
  description?: string
  venue?: string
  city?: string
  start_date: string          // ISO 8601
  end_date?: string
  image_url?: string
  ticket_url?: string
  min_price?: number
  category?: string
  tags?: string[]
}

interface EventpopResponse {
  events: EventpopEvent[]
  meta?: {
    total?: number
    page?: number
  }
}

// ─── Category mapping ─────────────────────────────────────────────────────────

const CATEGORY_MAP: Record<string, 'festival' | 'market' | 'concert' | 'food' | 'cultural' | 'sports'> = {
  festival: 'festival',
  market: 'market',
  music: 'concert',
  concert: 'concert',
  food: 'food',
  cultural: 'cultural',
  culture: 'cultural',
  sport: 'sports',
  sports: 'sports',
}

function mapCategory(raw?: string): 'festival' | 'market' | 'concert' | 'food' | 'cultural' | 'sports' | null {
  if (!raw) return null
  const lower = raw.toLowerCase()
  return CATEGORY_MAP[lower] ?? null
}

// ─── Parse API response into insert shape ─────────────────────────────────────

export function parseEventpopEvent(raw: EventpopEvent): Omit<NewCuratedEvent, 'source' | 'externalId'> | null {
  if (!raw.id || !raw.title || !raw.start_date) return null

  const eventDate = new Date(raw.start_date)
  if (isNaN(eventDate.getTime())) return null

  const endDate = raw.end_date ? new Date(raw.end_date) : null
  if (endDate && isNaN(endDate.getTime())) return null

  return {
    titleEn: raw.title,
    titleTh: '',
    titleZh: '',
    descriptionEn: raw.description ?? '',
    descriptionTh: '',
    descriptionZh: '',
    venue: raw.venue ?? '',
    city: raw.city ?? 'Bangkok',
    eventDate,
    endDate,
    imageUrl: raw.image_url ?? null,
    ticketUrl: raw.ticket_url ?? null,
    priceMin: raw.min_price ?? null,
    category: mapCategory(raw.category),
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

// ─── Fetch from Eventpop API ──────────────────────────────────────────────────

export interface ParsedEventpopEvent {
  externalId: string
  data: Omit<NewCuratedEvent, 'source' | 'externalId'>
}

export async function fetchEventpopEvents(): Promise<ParsedEventpopEvent[] | null> {
  const apiKey = process.env.EVENTPOP_API_KEY
  if (!apiKey) return null

  try {
    const url = new URL(`${EVENTPOP_BASE}/events`)
    url.searchParams.set('location', 'Bangkok')
    url.searchParams.set('upcoming', 'true')
    url.searchParams.set('sort', 'date')
    url.searchParams.set('per_page', '50')

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      next: { revalidate: CACHE_TTL_MS / 1000 },
    })

    if (!res.ok) {
      logger.error('eventpop.api_error', { status: res.status, statusText: res.statusText })
      return null
    }

    const body = (await res.json()) as EventpopResponse
    const events = body.events ?? []

    const parsed: ParsedEventpopEvent[] = []
    for (const raw of events) {
      const data = parseEventpopEvent(raw)
      if (data) {
        parsed.push({ externalId: String(raw.id), data })
      }
    }

    return parsed
  } catch (err) {
    logger.error('eventpop.fetch_failed', { error: String(err) })
    return null
  }
}

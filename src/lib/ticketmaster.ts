// Ticketmaster Discovery API v2 — fetches upcoming events near Ayutthaya/Bangkok.
// Falls back to a static Thai festival calendar when the API key is absent or the call fails.
//
// Free tier: 5,000 calls / day  (https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/)

import { logger } from '@/lib/logger'

// ─── Raw API types ─────────────────────────────────────────────────────────────

export interface RawTicketmasterImage {
  url: string
  ratio: string
  width: number
  height: number
}

export interface RawTicketmasterEvent {
  id: string
  name: string
  url: string
  images: RawTicketmasterImage[]
  dates: { start: { dateTime: string } }
  _embedded?: { venues?: { name: string; city: { name: string } }[] }
  classifications?: { segment: { name: string }; genre: { name: string } }[]
  priceRanges?: { min: number; currency: string }[]
}

// ─── Parsed shape (matches cachedEvents insert) ────────────────────────────────

export interface ParsedEvent {
  externalId: string
  title: string
  venue: string
  city: string
  eventDate: Date
  imageUrl: string | null
  ticketUrl: string
  priceMin: number | null
  genre: string | null
  fetchedAt: Date
  expiresAt: Date
}

// ─── Parser ───────────────────────────────────────────────────────────────────

export function parseTicketmasterEvent(raw: RawTicketmasterEvent): ParsedEvent {
  const fetchedAt = new Date()
  const expiresAt = new Date(fetchedAt.getTime() + 6 * 60 * 60 * 1000) // 6 h TTL

  const venue = raw._embedded?.venues?.[0]?.name ?? ''
  const city = raw._embedded?.venues?.[0]?.city?.name ?? 'Bangkok'

  // Prefer widest 16:9 image
  const best16x9 = raw.images
    .filter((img) => img.ratio === '16_9')
    .sort((a, b) => b.width - a.width)[0]
  const imageUrl = (best16x9 ?? raw.images[0])?.url ?? null

  const priceMin = raw.priceRanges?.[0]?.min ?? null
  const genre = raw.classifications?.[0]?.genre?.name ?? null

  return {
    externalId: raw.id,
    title: raw.name,
    venue,
    city,
    eventDate: new Date(raw.dates.start.dateTime),
    imageUrl,
    ticketUrl: raw.url,
    priceMin: typeof priceMin === 'number' ? priceMin : null,
    genre,
    fetchedAt,
    expiresAt,
  }
}

// ─── Fetch from Ticketmaster API ───────────────────────────────────────────────

export async function fetchTicketmasterEvents(): Promise<ParsedEvent[]> {
  const apiKey = process.env.TICKETMASTER_API_KEY
  if (!apiKey) {
    logger.info('ticketmaster.no_api_key — using static festival fallback')
    return getStaticFestivalFallback()
  }

  const url = new URL('https://app.ticketmaster.com/discovery/v2/events.json')
  url.searchParams.set('apikey', apiKey)
  url.searchParams.set('city', 'Bangkok')
  url.searchParams.set('radius', '150')
  url.searchParams.set('unit', 'km')
  url.searchParams.set('size', '10')
  url.searchParams.set('sort', 'date,asc')

  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      logger.error('ticketmaster.fetch_failed', { status: res.status })
      return getStaticFestivalFallback()
    }

    const data = (await res.json()) as {
      _embedded?: { events?: RawTicketmasterEvent[] }
    }

    const rawEvents = data._embedded?.events ?? []
    return rawEvents.map(parseTicketmasterEvent)
  } catch (err) {
    logger.error('ticketmaster.fetch_error', { error: String(err) })
    return getStaticFestivalFallback()
  }
}

// ─── Static Thai festival fallback ────────────────────────────────────────────
// Used when no API key is configured or the live call fails.
// Dates are adjusted to the current or next occurrence relative to today.

export function getStaticFestivalFallback(): ParsedEvent[] {
  const now = new Date()
  const year = now.getFullYear()
  const fetchedAt = now
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24h TTL for static data

  function nextOccurrence(month: number, day: number): Date {
    const candidate = new Date(year, month, day, 12, 0, 0)
    return candidate < now ? new Date(year + 1, month, day, 12, 0, 0) : candidate
  }

  const festivals = [
    {
      id: 'static-songkran',
      title: 'Songkran Festival (Thai New Year)',
      venue: 'Ayutthaya Historical Park',
      city: 'Ayutthaya',
      date: nextOccurrence(3, 13), // April 13 (month 3 = April)
    },
    {
      id: 'static-loi-krathong',
      title: 'Loi Krathong (Festival of Lights)',
      venue: 'Ayutthaya Historical Park',
      city: 'Ayutthaya',
      date: nextOccurrence(10, 5), // ~November 5 (month 10 = November)
    },
    {
      id: 'static-makha-bucha',
      title: 'Makha Bucha Day',
      venue: 'Wat Rachaburana, Ayutthaya',
      city: 'Ayutthaya',
      date: nextOccurrence(1, 12), // ~February 12 (month 1 = February)
    },
    {
      id: 'static-royal-ploughing',
      title: 'Royal Ploughing Ceremony',
      venue: 'Sanam Luang, Bangkok',
      city: 'Bangkok',
      date: nextOccurrence(4, 9), // ~May 9 (month 4 = May)
    },
    {
      id: 'static-visakha-bucha',
      title: 'Visakha Bucha Day',
      venue: 'Wat Phra Si Sanphet, Ayutthaya',
      city: 'Ayutthaya',
      date: nextOccurrence(4, 22), // ~May 22 (month 4 = May)
    },
  ]

  return festivals.map(({ id, title, venue, city, date }) => ({
    externalId: id,
    title,
    venue,
    city,
    eventDate: date,
    imageUrl: null,
    ticketUrl: 'https://tourismthailand.org',
    priceMin: null,
    genre: 'Festival',
    fetchedAt,
    expiresAt,
  }))
}

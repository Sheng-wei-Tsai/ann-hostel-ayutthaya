// Bandsintown — concert & live music events for Thailand.
// No signup required — any app_id string works (free public API).
// Set BANDSINTOWN_APP_ID to any identifier string (e.g. your app name).
// Returns null (graceful degradation) when BANDSINTOWN_APP_ID is absent.

import type { ParsedEvent } from '@/lib/ticketmaster'

const BIT_BASE = 'https://rest.bandsintown.com'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

// Thai artist roster — queried individually since per-artist endpoint is reliable.
// Covers resident Thai artists + major international acts that tour Bangkok.
const THAI_ARTISTS = [
  'Phum Viphurit',
  'Jeff Satur',
  'Getsunova',
  'Bodyslam',
  'Big Ass',
  'Pause Petch',
  'Mew Suppasit',
  'Paradox',
  'Scrubb',
  'Slot Machine',
  'The Toys',
  'Labanoon',
  'Potato',
  'Clash',
  'Singular',
  'Three Man Down',
  'MILLI',
  'Dungdang',
  'Stamp',
]

// ─── Raw API types ─────────────────────────────────────────────────────────────

interface BitVenue {
  city?: string
  country?: string
  name?: string
  latitude?: string
  longitude?: string
}

interface BitEvent {
  id?: string
  artist_id?: string
  url?: string
  on_sale_datetime?: string
  datetime?: string              // ISO 8601 event start
  description?: string
  title?: string
  lineup?: string[]
  venue?: BitVenue
}

interface BitArtist {
  id?: string
  name?: string
  image_url?: string
  url?: string
}

// ─── Map to ParsedEvent ───────────────────────────────────────────────────────

function parseBitEvent(raw: BitEvent, artist: BitArtist): ParsedEvent | null {
  const id = raw.id
  if (!id) return null

  const datetimeStr = raw.datetime
  if (!datetimeStr) return null
  const eventDate = new Date(datetimeStr)
  if (isNaN(eventDate.getTime())) return null

  if (eventDate < new Date()) return null  // skip past events

  const venue = raw.venue?.name ?? ''
  const city = raw.venue?.city ?? 'Bangkok'
  const country = raw.venue?.country ?? ''

  // Filter to Thailand only
  if (country && country !== 'Thailand' && country !== 'TH') return null

  const title = raw.title ?? `${artist.name ?? 'Concert'} live in ${city}`
  const ticketUrl = raw.url ?? `https://www.bandsintown.com/e/${id}`

  const now = new Date()
  const expiresAt = new Date(now.getTime() + CACHE_TTL_MS)

  return {
    externalId: `bit_${id}`,
    title,
    venue,
    city,
    eventDate,
    imageUrl: artist.image_url ?? null,
    ticketUrl,
    priceMin: null,
    genre: 'concerts',
    fetchedAt: now,
    expiresAt,
  }
}

// ─── Fetch from Bandsintown API ───────────────────────────────────────────────

export async function fetchBandsintownEvents(): Promise<ParsedEvent[] | null> {
  const appId = process.env.BANDSINTOWN_APP_ID
  if (!appId) return null

  const allParsed: ParsedEvent[] = []
  const seen = new Set<string>()

  for (const artistName of THAI_ARTISTS) {
    try {
      const encodedArtist = encodeURIComponent(artistName)

      // Fetch artist metadata (for image)
      const artistRes = await fetch(
        `${BIT_BASE}/artists/${encodedArtist}?app_id=${appId}`,
        { next: { revalidate: 0 } },
      )
      const artist: BitArtist = artistRes.ok ? ((await artistRes.json()) as BitArtist) : {}

      // Fetch upcoming events
      const eventsRes = await fetch(
        `${BIT_BASE}/artists/${encodedArtist}/events?app_id=${appId}&date=upcoming`,
        { next: { revalidate: 0 } },
      )
      if (!eventsRes.ok) continue

      const events = (await eventsRes.json()) as BitEvent[]
      if (!Array.isArray(events)) continue

      for (const raw of events) {
        const parsed = parseBitEvent(raw, artist)
        if (parsed && !seen.has(parsed.externalId)) {
          seen.add(parsed.externalId)
          allParsed.push(parsed)
        }
      }
    } catch {
      // skip this artist, continue with others
    }
  }

  return allParsed.length > 0 ? allParsed : null
}

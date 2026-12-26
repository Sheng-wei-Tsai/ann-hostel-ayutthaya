import { hostel } from '@/lib/hostel'
// TAT Data API v2 adapter — official Tourism Authority of Thailand source.
// Spec: https://tatdataapi.io/api/docs-json (OpenAPI 3.0, "TAT API V2 1.2").
// Auth: x-api-key header. Accept-Language header is REQUIRED (th | en).
//
// Live behavior (verified 2026-06-13) differs from the spec:
// - The events catalogue is Thai-only (~22k rows); Accept-Language: en returns
//   ZERO list rows. EN translations exist only on /events/{id} details.
// - List filters provinceId / latitude / upcoming are ignored server-side.
//   keyword= works — we query 'อยุธยา' and 'กรุงเทพ' and date-filter locally.
// - /places returns placeId, latitude, longitude as STRINGS, distance in
//   metres — coordinates are normalized and hostel distance computed locally.

import type { NewCuratedEvent } from '@db/schema'
import { logger } from '@/lib/logger'

const TAT_BASE = 'https://tatdataapi.io/api/v2'

const HOSTEL_LAT = hostel.latitude
const HOSTEL_LNG = hostel.longitude

// Live province IDs (from /location/provinces)
const PROVINCE_AYUTTHAYA = 229
const PROVINCE_BANGKOK = 219

const MAX_EVENTS = 40
const LIST_PAGES = 8         // 8 × 100 rows scanned per run
const DETAIL_CONCURRENCY = 5

// ─── Raw API types (live-verified) ────────────────────────────────────────────

export interface RawTatEvent {
  eventId: number
  name: string
  startDate: string | null
  endDate?: string | null
  latitude?: number | string | null
  longitude?: number | string | null
  categories?: Array<{ categoryId: number; name: string }>
  information?: { introduction?: string | null; htmlDetail?: string | null }
  location?: { province?: { provinceId: number; name: string } }
  mobileImage_urls?: string[]
  desktopImage_urls?: string[]
  thumbnailUrl?: string | null
  googleMapUrl?: string | null
  tags?: string[]
  fullPathUrl?: string | null
}

export interface RawTatPlace {
  status?: string
  placeId: number | string
  name: string
  introduction?: string | null
  category?: { categoryId: number; name: string }
  latitude?: number | string | null
  longitude?: number | string | null
  location?: {
    address?: string | null
    province?: { provinceId: number; name: string }
  }
  thumbnailUrl?: string[]
  tags?: string[]
  distance?: number | null   // metres, relative to the query point
  updatedAt?: string
}

interface TatListResponse<T> {
  data?: T[]
}

// ─── Pure helpers ─────────────────────────────────────────────────────────────

function toNum(v: number | string | null | undefined): number | null {
  if (v == null) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(a))
}

// TAT category labels (EN or TH) → site category enum (card badge keys).
export function normalizeTatCategory(label: string | undefined): string {
  const l = (label ?? '').toLowerCase()
  if (l.includes('festival') || l.includes('event') || l.includes('เทศกาล')) return 'festival'
  if (l.includes('exhibition') || l.includes('art') || l.includes('นิทรรศการ') || l.includes('ศิลปะ')) return 'exhibition'
  if (l.includes('concert') || l.includes('music') || l.includes('คอนเสิร์ต') || l.includes('ดนตรี')) return 'concert'
  if (l.includes('market') || l.includes('food') || l.includes('ตลาด') || l.includes('อาหาร')) return 'market'
  if (l.includes('sport') || l.includes('run') || l.includes('marathon') || l.includes('กีฬา') || l.includes('วิ่ง')) return 'sports'
  return 'cultural'
}

// Live TAT data sometimes substitutes a Google Maps tile or an .html asset
// page for a missing photo — neither is a real image. Never accept them.
function isUsableImage(url: string | null | undefined): url is string {
  if (!url) return false
  if (url.includes('google.com/maps')) return false
  if (/\.(html?|pdf)(\?|$)/i.test(url)) return false
  return true
}

function pickImage(...candidates: Array<string | null | undefined>): string | undefined {
  for (const c of candidates) if (isUsableImage(c)) return c
  return undefined
}

/** Running or future events only, sorted by start date. */
export function filterUpcomingTatEvents(rows: RawTatEvent[], now: Date): RawTatEvent[] {
  return rows
    .filter((e) => {
      if (!e.startDate) return false
      const last = new Date(e.endDate || e.startDate)
      return !Number.isNaN(last.getTime()) && last >= now
    })
    .sort((a, b) => new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime())
}

/**
 * Upcoming events ranked for UNIT 2 guests: Ayutthaya first, Bangkok (the
 * day-trip city) second, the rest of Thailand after — each group by date.
 * TAT's BKK/AYU inventory is seasonal and sometimes thin; nationwide majors
 * keep the page alive between festival seasons.
 */
export function rankTatEvents(rows: RawTatEvent[], now: Date): RawTatEvent[] {
  const group = (e: RawTatEvent): number => {
    const pid = e.location?.province?.provinceId
    if (pid === PROVINCE_AYUTTHAYA) return 0
    if (pid === PROVINCE_BANGKOK) return 1
    return 2
  }
  return filterUpcomingTatEvents(rows, now).sort((a, b) => {
    const g = group(a) - group(b)
    if (g !== 0) return g
    return new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime()
  })
}

// ─── Builders ─────────────────────────────────────────────────────────────────

export interface ParsedTatEvent {
  externalId: string
  data: Omit<NewCuratedEvent, 'source' | 'externalId'>
}

/**
 * Canonical Thai list row + optional EN detail → curated-event row.
 * The EN detail supplies international title/description/page when available;
 * otherwise the Thai strings stand in (many TAT names are already Latin).
 */
export function buildTatEvent(th: RawTatEvent, en: RawTatEvent | null): ParsedTatEvent | null {
  if (!th.name || !th.startDate) return null
  const eventDate = new Date(th.startDate)
  if (Number.isNaN(eventDate.getTime())) return null

  const city = en?.location?.province?.name ?? th.location?.province?.name ?? 'Thailand'
  const categoryLabel = en?.categories?.[0]?.name ?? th.categories?.[0]?.name

  return {
    externalId: `tat-${th.eventId}`,
    data: {
      titleEn: en?.name || th.name,
      titleTh: th.name,
      titleZh: undefined,
      descriptionEn: en?.information?.introduction ?? undefined,
      descriptionTh: th.information?.introduction ?? undefined,
      descriptionZh: undefined,
      venue: city,
      city,
      eventDate,
      endDate: th.endDate ? new Date(th.endDate) : undefined,
      imageUrl: pickImage(
        th.thumbnailUrl,
        en?.thumbnailUrl,
        en?.desktopImage_urls?.[0],
        en?.mobileImage_urls?.[0],
      ),
      ticketUrl: en?.fullPathUrl ?? th.fullPathUrl ?? undefined,
      priceMin: undefined,
      category: normalizeTatCategory(categoryLabel),
      active: true,
    },
  }
}

export interface ParsedTatPlace {
  externalId: string
  name: string
  introduction: string | null
  category: string
  latitude: number
  longitude: number
  distanceKm: number
  imageUrl: string | null
  address: string | null
  province: string
}

// Live data mixes Google Maps tile URLs into thumbnailUrl[] — those hosts are
// not next/image-approved and tiles are not photos. Trust only TAT's own CDN.
function pickPlaceImage(urls: string[] | undefined): string | null {
  return urls?.find((u) => u.includes('tatdataapi.io') && isUsableImage(u)) ?? null
}

export function parseTatPlace(raw: RawTatPlace): ParsedTatPlace | null {
  const lat = toNum(raw.latitude)
  const lng = toNum(raw.longitude)
  if (!raw.name || lat == null || lng == null) return null
  return {
    externalId: `tat-place-${raw.placeId}`,
    name: raw.name,
    introduction: raw.introduction || null,
    category: raw.category?.name ?? 'Attraction',
    latitude: lat,
    longitude: lng,
    // Computed locally — the API's `distance` is metres from the query point.
    distanceKm: haversineKm(HOSTEL_LAT, HOSTEL_LNG, lat, lng),
    imageUrl: pickPlaceImage(raw.thumbnailUrl),
    address: raw.location?.address || null,
    province: raw.location?.province?.name ?? 'Phra Nakhon Si Ayutthaya',
  }
}

// ─── Fetchers (cron-side) ─────────────────────────────────────────────────────

async function tatGet<T>(path: string, params: Record<string, string>, lang: 'en' | 'th'): Promise<T | null> {
  const apiKey = process.env.TAT_API_KEY
  if (!apiKey) return null

  const url = new URL(`${TAT_BASE}${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)

  const res = await fetch(url.toString(), {
    headers: {
      'x-api-key': apiKey,
      'Accept-Language': lang,
      Accept: 'application/json',
    },
    next: { revalidate: 0 },
  })
  if (!res.ok) {
    logger.error('tat.api_error', { path, lang, status: res.status })
    return null
  }
  return (await res.json()) as T
}

async function fetchEnDetail(eventId: number): Promise<RawTatEvent | null> {
  return tatGet<RawTatEvent>(`/events/${eventId}`, {}, 'en')
}

/**
 * Upcoming Ayutthaya + Bangkok events. Thai list is canonical; EN details are
 * fetched per event (bounded concurrency) for translations.
 * Returns null when the key is absent/invalid.
 */
export async function fetchTatEvents(now = new Date()): Promise<ParsedTatEvent[] | null> {
  try {
    // The list endpoint ignores province/geo/upcoming filters (live-verified),
    // so we sweep the first LIST_PAGES pages (newest-updated first) and filter
    // + rank locally.
    const lists = await Promise.all(
      Array.from({ length: LIST_PAGES }, (_, i) =>
        tatGet<TatListResponse<RawTatEvent>>('/events', { limit: '100', page: String(i + 1) }, 'th'),
      ),
    )
    if (lists.every((l) => l === null)) return null

    const byId = new Map<number, RawTatEvent>()
    for (const list of lists) {
      for (const row of list?.data ?? []) byId.set(row.eventId, row)
    }

    const upcoming = rankTatEvents([...byId.values()], now).slice(0, MAX_EVENTS)

    // EN details with bounded concurrency — ~40 extra calls per daily run.
    const details = new Map<number, RawTatEvent | null>()
    for (let i = 0; i < upcoming.length; i += DETAIL_CONCURRENCY) {
      const chunk = upcoming.slice(i, i + DETAIL_CONCURRENCY)
      const fetched = await Promise.all(chunk.map((e) => fetchEnDetail(e.eventId).catch(() => null)))
      chunk.forEach((e, j) => details.set(e.eventId, fetched[j] ?? null))
    }

    return upcoming
      .map((th) => buildTatEvent(th, details.get(th.eventId) ?? null))
      .filter((e): e is ParsedTatEvent => e !== null)
  } catch (err) {
    logger.error('tat.events_fetch_failed', { error: String(err) })
    return null
  }
}

/** Attractions around the hostel (geo search, published + thumbnail only). */
export async function fetchTatAttractions(limit = 30): Promise<ParsedTatPlace[] | null> {
  try {
    const body = await tatGet<TatListResponse<RawTatPlace>>(
      '/places',
      {
        latitude: String(HOSTEL_LAT),
        longitude: String(HOSTEL_LNG),
        place_category: 'attraction',
        has_thumbnail: 'true',
        has_name: 'true',
        status: 'Published',
        limit: String(limit),
        page: '1',
      },
      'en',
    )
    if (!body) return null
    return (body.data ?? [])
      .map(parseTatPlace)
      .filter((p): p is ParsedTatPlace => p !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm)
  } catch (err) {
    logger.error('tat.places_fetch_failed', { error: String(err) })
    return null
  }
}

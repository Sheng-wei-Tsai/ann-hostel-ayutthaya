// AviationStack API client — scheduled flight arrivals for Bangkok airports.
// Free tier: 100 requests/month. Data is forward-looking (next 48h).
// Degrades gracefully when AVIATIONSTACK_API_KEY is absent.
// https://aviationstack.com/documentation

import type { NewScheduledFlight } from '@db/schema'
import { logger } from '@/lib/logger'

const AVIATIONSTACK_BASE = 'http://api.aviationstack.com/v1'
const EXPIRES_IN_MS = 48 * 60 * 60 * 1000  // 48h TTL

// ─── Types from AviationStack API ────────────────────────────────────────────

interface AviationStackFlight {
  flight?: {
    iata?: string
    number?: string
  }
  airline?: {
    iata?: string
    name?: string
  }
  departure?: {
    iata?: string
    airport?: string
  }
  arrival?: {
    iata?: string
    scheduled?: string
  }
  flight_status?: string
}

interface AviationStackResponse {
  data?: AviationStackFlight[]
  error?: {
    code?: string
    message?: string
  }
}

// ─── Parse single flight ──────────────────────────────────────────────────────

export function parseAviationStackFlight(
  raw: AviationStackFlight,
  airportCode: 'BKK' | 'DMK',
): Omit<NewScheduledFlight, 'fetchedAt' | 'expiresAt'> | null {
  const flightNumber = raw.flight?.iata ?? raw.flight?.number
  const scheduledArrivalStr = raw.arrival?.scheduled
  if (!flightNumber || !scheduledArrivalStr) return null

  const scheduledArrival = new Date(scheduledArrivalStr)
  if (isNaN(scheduledArrival.getTime())) return null

  return {
    flightNumber,
    airportCode,
    airlineIata: raw.airline?.iata ?? null,
    airlineName: raw.airline?.name ?? null,
    departureIata: raw.departure?.iata ?? null,
    departureCity: raw.departure?.airport ?? null,
    scheduledArrival,
    status: raw.flight_status ?? null,
  }
}

// ─── Fetch scheduled arrivals for a given airport ─────────────────────────────

export interface ParsedScheduledFlight {
  data: Omit<NewScheduledFlight, 'fetchedAt' | 'expiresAt'>
  fetchedAt: Date
  expiresAt: Date
}

export async function fetchScheduledArrivals(
  airport: 'BKK' | 'DMK',
): Promise<ParsedScheduledFlight[] | null> {
  const apiKey = process.env.AVIATIONSTACK_API_KEY
  if (!apiKey) return null

  try {
    const url = new URL(`${AVIATIONSTACK_BASE}/flights`)
    url.searchParams.set('access_key', apiKey)
    url.searchParams.set('arr_iata', airport)
    url.searchParams.set('flight_status', 'scheduled')
    url.searchParams.set('limit', '100')

    const res = await fetch(url.toString(), {
      next: { revalidate: 3600 },  // 1h cache
    })

    if (!res.ok) {
      logger.error('aviation.api_error', { status: res.status, statusText: res.statusText })
      return null
    }

    const body = (await res.json()) as AviationStackResponse

    if (body.error) {
      logger.error('aviation.api_error_response', { error: body.error })
      return null
    }

    const now = new Date()
    const expiresAt = new Date(now.getTime() + EXPIRES_IN_MS)
    const parsed: ParsedScheduledFlight[] = []

    for (const raw of body.data ?? []) {
      const data = parseAviationStackFlight(raw, airport)
      if (data) {
        parsed.push({ data, fetchedAt: now, expiresAt })
      }
    }

    return parsed
  } catch (err) {
    logger.error('aviation.fetch_failed', { error: String(err) })
    return null
  }
}

// ─── Look up a specific flight by number and date ─────────────────────────────

export interface FlightDetails {
  flightNumber: string
  airlineName: string | null
  departureCity: string | null
  departureIata: string | null
  scheduledArrival: Date
  status: string | null
}

export async function lookupFlight(
  flightNumber: string,
  date: string,  // YYYY-MM-DD
): Promise<FlightDetails | null> {
  const apiKey = process.env.AVIATIONSTACK_API_KEY
  if (!apiKey) return null

  try {
    const url = new URL(`${AVIATIONSTACK_BASE}/flights`)
    url.searchParams.set('access_key', apiKey)
    url.searchParams.set('flight_iata', flightNumber.toUpperCase())
    url.searchParams.set('flight_date', date)

    const res = await fetch(url.toString())
    if (!res.ok) return null

    const body = (await res.json()) as AviationStackResponse
    const first = body.data?.[0]
    if (!first) return null

    const scheduledArrivalStr = first.arrival?.scheduled
    if (!scheduledArrivalStr) return null
    const scheduledArrival = new Date(scheduledArrivalStr)
    if (isNaN(scheduledArrival.getTime())) return null

    return {
      flightNumber: first.flight?.iata ?? flightNumber,
      airlineName: first.airline?.name ?? null,
      departureCity: first.departure?.airport ?? null,
      departureIata: first.departure?.iata ?? null,
      scheduledArrival,
      status: first.flight_status ?? null,
    }
  } catch {
    return null
  }
}

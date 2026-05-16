// AeroDataBox — rich flight data via RapidAPI (600 calls/mo free tier).
// Signup: https://rapidapi.com/aedbx-aedbx/api/aerodatabox
// Auth: uses RAPIDAPI_KEY (shared key for all RapidAPI subscriptions).
// Returns null (graceful degradation) when RAPIDAPI_KEY is absent.

import type { NewScheduledFlight } from '@db/schema'
import type { ParsedScheduledFlight } from '@/lib/aviation'
import { logger } from '@/lib/logger'

const AERODATABOX_HOST = 'aerodatabox.p.rapidapi.com'
const AERODATABOX_BASE = `https://${AERODATABOX_HOST}`
const EXPIRES_IN_MS = 6 * 60 * 60 * 1000  // 6h TTL

// ─── Raw API types ─────────────────────────────────────────────────────────────

interface AdbxAirport {
  iata?: string
  name?: string
  municipalityName?: string    // city name
}

interface AdbxTime {
  utc?: string                 // ISO 8601 UTC
  local?: string               // ISO 8601 local
}

interface AdbxAirline {
  iata?: string
  icao?: string
  name?: string
}

interface AdbxAircraft {
  model?: string
  reg?: string
}

interface AdbxFlight {
  number?: string              // flight number e.g. "TG202"
  codeshareStatus?: string
  status?: string              // "Scheduled" | "Active" | "Landed" | "Cancelled"
  airline?: AdbxAirline
  departure?: {
    airport?: AdbxAirport
    scheduledTimeUtc?: AdbxTime
  }
  arrival?: {
    airport?: AdbxAirport
    scheduledTimeUtc?: AdbxTime
    predictedTimeUtc?: AdbxTime
    runwayTimeUtc?: AdbxTime
    terminal?: string
  }
  aircraft?: AdbxAircraft
}

interface AdbxResponse {
  arrivals?: AdbxFlight[]
  departures?: AdbxFlight[]
  items?: AdbxFlight[]        // some endpoint variants
}

// ─── Parse single flight ──────────────────────────────────────────────────────

function parseAdbxFlight(
  raw: AdbxFlight,
  airportCode: 'BKK' | 'DMK',
): Omit<NewScheduledFlight, 'fetchedAt' | 'expiresAt'> | null {
  const flightNumber = raw.number
  if (!flightNumber) return null

  const arrivalStr =
    raw.arrival?.runwayTimeUtc?.utc ??
    raw.arrival?.predictedTimeUtc?.utc ??
    raw.arrival?.scheduledTimeUtc?.utc
  if (!arrivalStr) return null

  const scheduledArrival = new Date(arrivalStr)
  if (isNaN(scheduledArrival.getTime())) return null

  const departureCity =
    raw.departure?.airport?.municipalityName ??
    raw.departure?.airport?.name ??
    null

  return {
    flightNumber,
    airportCode,
    airlineIata: raw.airline?.iata ?? null,
    airlineName: raw.airline?.name ?? null,
    departureIata: raw.departure?.airport?.iata ?? null,
    departureCity,
    scheduledArrival,
    status: raw.status?.toLowerCase() ?? null,
  }
}

// ─── Fetch arrivals for a given airport (next 12h window) ────────────────────

export async function fetchAerodataboxArrivals(
  airport: 'BKK' | 'DMK',
): Promise<ParsedScheduledFlight[] | null> {
  const apiKey = process.env.RAPIDAPI_KEY
  if (!apiKey) return null

  try {
    const now = new Date()
    const windowEnd = new Date(now.getTime() + 12 * 60 * 60 * 1000)  // next 12h

    const fmt = (d: Date): string => {
      const pad = (n: number) => String(n).padStart(2, '0')
      return (
        d.getUTCFullYear() +
        '-' + pad(d.getUTCMonth() + 1) +
        '-' + pad(d.getUTCDate()) +
        'T' + pad(d.getUTCHours()) +
        ':' + pad(d.getUTCMinutes())
      )
    }

    const url = `${AERODATABOX_BASE}/flights/airports/iata/${airport}/${fmt(now)}/${fmt(windowEnd)}` +
      '?withLeg=true&direction=Arrival&withCancelled=false&withCodeshared=true&withCargo=false'

    const res = await fetch(url, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': AERODATABOX_HOST,
        Accept: 'application/json',
      },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      logger.error('aerodatabox.api_error', { airport, status: res.status, statusText: res.statusText })
      return null
    }

    const body = (await res.json()) as AdbxResponse
    const items = body.arrivals ?? body.items ?? []

    const fetchedAt = new Date()
    const expiresAt = new Date(fetchedAt.getTime() + EXPIRES_IN_MS)
    const parsed: ParsedScheduledFlight[] = []

    for (const raw of items) {
      const data = parseAdbxFlight(raw, airport)
      if (data) parsed.push({ data, fetchedAt, expiresAt })
    }

    return parsed
  } catch (err) {
    logger.error('aerodatabox.fetch_failed', { error: String(err) })
    return null
  }
}

// ─── Look up a specific flight (for save-flight enrichment) ──────────────────

export interface AdbxFlightDetails {
  flightNumber: string
  airlineName: string | null
  departureCity: string | null
  departureIata: string | null
  scheduledArrival: Date
  status: string | null
}

export async function lookupFlightAerodatabox(
  flightNumber: string,
  date: string,  // YYYY-MM-DD
): Promise<AdbxFlightDetails | null> {
  const apiKey = process.env.RAPIDAPI_KEY
  if (!apiKey) return null

  try {
    const url = `${AERODATABOX_BASE}/flights/number/${encodeURIComponent(flightNumber)}/${date}?withAircraftImage=false&withLocation=false`

    const res = await fetch(url, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': AERODATABOX_HOST,
        Accept: 'application/json',
      },
      next: { revalidate: 0 },
    })

    if (!res.ok) return null

    const body = (await res.json()) as AdbxFlight[]
    const first = Array.isArray(body) ? body[0] : null
    if (!first) return null

    const arrivalStr =
      first.arrival?.runwayTimeUtc?.utc ??
      first.arrival?.predictedTimeUtc?.utc ??
      first.arrival?.scheduledTimeUtc?.utc
    if (!arrivalStr) return null

    const scheduledArrival = new Date(arrivalStr)
    if (isNaN(scheduledArrival.getTime())) return null

    return {
      flightNumber: first.number ?? flightNumber,
      airlineName: first.airline?.name ?? null,
      departureCity:
        first.departure?.airport?.municipalityName ??
        first.departure?.airport?.name ??
        null,
      departureIata: first.departure?.airport?.iata ?? null,
      scheduledArrival,
      status: first.status?.toLowerCase() ?? null,
    }
  } catch {
    return null
  }
}

// OpenSky Network — free flight arrival data (no API key required).
// Fetches recent arrivals for Don Mueang (VTBD/DMK) and Suvarnabhumi (VTBS/BKK).
//
// API docs: https://opensky-network.org/apidoc/rest.html#arrivals-by-airport
// Rate limit: ~400 API credits/day (anonymous), 4000/day (registered account)
// Data covers: past 7 days only (historical, not scheduled)

import { logger } from '@/lib/logger'

// ─── Raw API types ─────────────────────────────────────────────────────────────

export interface RawOpenSkyFlight {
  icao24: string
  callsign: string | null
  estDepartureAirport: string | null
  estArrivalAirport: string | null
  firstSeen: number  // unix timestamp
  lastSeen: number   // unix timestamp — used as scheduledArrival
  arrivalAirportCandidatesCount: number
  departureAirportCandidatesCount: number
}

// ─── Parsed shape (matches cachedFlights insert) ───────────────────────────────

export interface ParsedFlight {
  airportCode: string
  airportIcao: string
  callsign: string
  originCountry: string
  departureIcao: string | null
  departureCity: string | null
  scheduledArrival: Date
  fetchedAt: Date
  expiresAt: Date
}

// ─── ICAO airport → city name lookup ──────────────────────────────────────────
// Common origin airports for flights into Bangkok.

const ICAO_CITY_MAP: Record<string, string> = {
  // Asia
  VHHH: 'Hong Kong',
  WSSS: 'Singapore',
  RJTT: 'Tokyo (Haneda)',
  RJAA: 'Tokyo (Narita)',
  RKSI: 'Seoul (Incheon)',
  ZBAA: 'Beijing',
  ZSPD: 'Shanghai (Pudong)',
  ZGGG: 'Guangzhou',
  VMMC: 'Macau',
  RCTP: 'Taipei',
  WIII: 'Jakarta',
  WMKK: 'Kuala Lumpur',
  VOMM: 'Chennai',
  VIDP: 'Delhi',
  VABB: 'Mumbai',
  VCBI: 'Colombo',
  VGHS: 'Dhaka',
  PKBB: 'Karachi',
  OPKC: 'Karachi',
  OPRN: 'Islamabad',
  VNKT: 'Kathmandu',
  VYCZ: 'Yangon',
  VVNB: 'Hanoi',
  VVTS: 'Ho Chi Minh City',
  VDPP: 'Phnom Penh',
  VLVT: 'Vientiane',
  WBKK: 'Kota Kinabalu',
  RPLL: 'Manila',
  WADD: 'Denpasar (Bali)',
  // Middle East
  OMDB: 'Dubai',
  OMSJ: 'Sharjah',
  OMAA: 'Abu Dhabi',
  OERK: 'Riyadh',
  OKBK: 'Kuwait City',
  OTHH: 'Doha',
  OBBI: 'Bahrain',
  // Europe
  EGLL: 'London (Heathrow)',
  LFPG: 'Paris (CDG)',
  EDDF: 'Frankfurt',
  EHAM: 'Amsterdam',
  LEMD: 'Madrid',
  LIRF: 'Rome (Fiumicino)',
  LSZH: 'Zurich',
  LOWW: 'Vienna',
  EKCH: 'Copenhagen',
  // Australia / Pacific
  YSSY: 'Sydney',
  YMML: 'Melbourne',
  YBBN: 'Brisbane',
  NZAA: 'Auckland',
  // Americas
  KLAX: 'Los Angeles',
  KJFK: 'New York (JFK)',
  // Thai domestic (for completeness)
  VTCC: 'Chiang Mai',
  VTSP: 'Phuket',
  VTSM: 'Samui',
  VTUK: 'Krabi',
  VTPH: 'Hua Hin',
}

export function resolveDepartureCity(icao: string | null): string | null {
  if (!icao) return null
  return ICAO_CITY_MAP[icao] ?? null
}

// ─── Parser ───────────────────────────────────────────────────────────────────

export function parseOpenSkyFlight(
  raw: RawOpenSkyFlight,
  airportCode: string,
  airportIcao: string,
): ParsedFlight {
  const fetchedAt = new Date()
  const expiresAt = new Date(fetchedAt.getTime() + 24 * 60 * 60 * 1000) // 24h TTL

  const callsign = (raw.callsign ?? '').trim()
  const departureIcao = raw.estDepartureAirport ?? null
  const departureCity = resolveDepartureCity(departureIcao)

  return {
    airportCode,
    airportIcao,
    callsign,
    originCountry: '',  // OpenSky state vectors not fetched here; left empty
    departureIcao,
    departureCity,
    scheduledArrival: new Date(raw.lastSeen * 1000),
    fetchedAt,
    expiresAt,
  }
}

// ─── Airport constants ────────────────────────────────────────────────────────

export const AIRPORTS = [
  { airportCode: 'DMK', airportIcao: 'VTBD' },
  { airportCode: 'BKK', airportIcao: 'VTBS' },
] as const

// ─── Fetch from OpenSky API ───────────────────────────────────────────────────

export async function fetchArrivals(
  airportCode: string,
  airportIcao: string,
): Promise<ParsedFlight[]> {
  const now = Math.floor(Date.now() / 1000)
  const begin = now - 24 * 60 * 60 // past 24 hours
  const end = now

  const url = new URL('https://opensky-network.org/api/flights/arrival')
  url.searchParams.set('airport', airportIcao)
  url.searchParams.set('begin', String(begin))
  url.searchParams.set('end', String(end))

  try {
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 0 },
    })

    if (!res.ok) {
      logger.error('opensky.fetch_failed', { airportCode, status: res.status })
      return []
    }

    const data = (await res.json()) as RawOpenSkyFlight[]
    if (!Array.isArray(data)) return []

    // Take up to 10 most recent arrivals
    return data
      .sort((a, b) => b.lastSeen - a.lastSeen)
      .slice(0, 10)
      .map((flight) => parseOpenSkyFlight(flight, airportCode, airportIcao))
  } catch (err) {
    logger.error('opensky.fetch_error', { airportCode, error: String(err) })
    return []
  }
}

import { describe, it, expect } from 'vitest'
import {
  parseOpenSkyFlight,
  resolveDepartureCity,
  type RawOpenSkyFlight,
} from '@/lib/opensky'

// Fixture matching OpenSky /api/flights/arrival array element
const FIXTURE_FLIGHT: RawOpenSkyFlight = {
  icao24: 'a1b2c3',
  callsign: 'THA321  ', // OpenSky pads callsigns with spaces
  estDepartureAirport: 'OMDB',
  estArrivalAirport: 'VTBD',
  firstSeen: 1713600000,
  lastSeen: 1713607200,
  arrivalAirportCandidatesCount: 1,
  departureAirportCandidatesCount: 1,
}

const DMK = { airportCode: 'DMK', airportIcao: 'VTBD' }

describe('parseOpenSkyFlight', () => {
  it('maps airportCode and airportIcao', () => {
    const result = parseOpenSkyFlight(FIXTURE_FLIGHT, DMK.airportCode, DMK.airportIcao)
    expect(result.airportCode).toBe('DMK')
    expect(result.airportIcao).toBe('VTBD')
  })

  it('trims callsign whitespace', () => {
    const result = parseOpenSkyFlight(FIXTURE_FLIGHT, DMK.airportCode, DMK.airportIcao)
    expect(result.callsign).toBe('THA321')
  })

  it('maps departureIcao', () => {
    const result = parseOpenSkyFlight(FIXTURE_FLIGHT, DMK.airportCode, DMK.airportIcao)
    expect(result.departureIcao).toBe('OMDB')
  })

  it('derives departureCity from known ICAO table', () => {
    const result = parseOpenSkyFlight(FIXTURE_FLIGHT, DMK.airportCode, DMK.airportIcao)
    // OMDB = Dubai International
    expect(result.departureCity).toContain('Dubai')
  })

  it('sets departureCity to null for unknown ICAO', () => {
    const flight: RawOpenSkyFlight = { ...FIXTURE_FLIGHT, estDepartureAirport: 'ZZZZ' }
    const result = parseOpenSkyFlight(flight, DMK.airportCode, DMK.airportIcao)
    expect(result.departureCity).toBeNull()
  })

  it('converts lastSeen unix timestamp to a Date for scheduledArrival', () => {
    const result = parseOpenSkyFlight(FIXTURE_FLIGHT, DMK.airportCode, DMK.airportIcao)
    expect(result.scheduledArrival).toBeInstanceOf(Date)
    expect(result.scheduledArrival.getTime()).toBe(1713607200 * 1000)
  })

  it('sets expiresAt 24 hours after fetchedAt', () => {
    const result = parseOpenSkyFlight(FIXTURE_FLIGHT, DMK.airportCode, DMK.airportIcao)
    const diffMs = result.expiresAt.getTime() - result.fetchedAt.getTime()
    expect(diffMs).toBeGreaterThanOrEqual(24 * 60 * 60 * 1000 - 1000)
    expect(diffMs).toBeLessThanOrEqual(24 * 60 * 60 * 1000 + 1000)
  })

  it('handles null estDepartureAirport gracefully', () => {
    const flight: RawOpenSkyFlight = { ...FIXTURE_FLIGHT, estDepartureAirport: null }
    const result = parseOpenSkyFlight(flight, DMK.airportCode, DMK.airportIcao)
    expect(result.departureIcao).toBeNull()
    expect(result.departureCity).toBeNull()
  })
})

describe('resolveDepartureCity', () => {
  it('resolves well-known ICAO codes', () => {
    expect(resolveDepartureCity('VHHH')).toContain('Hong Kong')
    expect(resolveDepartureCity('WSSS')).toContain('Singapore')
    expect(resolveDepartureCity('RJTT')).toContain('Tokyo')
    expect(resolveDepartureCity('YSSY')).toContain('Sydney')
  })

  it('returns null for unknown codes', () => {
    expect(resolveDepartureCity('ZZZZ')).toBeNull()
    expect(resolveDepartureCity(null)).toBeNull()
  })
})

import { describe, it, expect } from 'vitest'
import {
  parseTicketmasterEvent,
  getStaticFestivalFallback,
  type RawTicketmasterEvent,
} from '@/lib/ticketmaster'

// Minimal fixture matching Ticketmaster Discovery API v2 shape
const FIXTURE_EVENT: RawTicketmasterEvent = {
  id: 'tm-123',
  name: 'Bangkok Jazz Festival',
  url: 'https://www.ticketmaster.com/event/tm-123',
  images: [
    { url: 'https://cdn.tm.com/small.jpg', ratio: '4_3', width: 320, height: 240 },
    { url: 'https://cdn.tm.com/large.jpg', ratio: '16_9', width: 1024, height: 576 },
  ],
  dates: { start: { dateTime: '2026-05-10T18:00:00Z' } },
  _embedded: {
    venues: [{ name: 'BITEC Bangkok', city: { name: 'Bangkok' } }],
  },
  classifications: [{ segment: { name: 'Music' }, genre: { name: 'Jazz' } }],
  priceRanges: [{ min: 500, currency: 'THB' }],
}

describe('parseTicketmasterEvent', () => {
  it('maps id and title', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.externalId).toBe('tm-123')
    expect(result.title).toBe('Bangkok Jazz Festival')
  })

  it('maps venue and city', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.venue).toBe('BITEC Bangkok')
    expect(result.city).toBe('Bangkok')
  })

  it('parses eventDate as a Date', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.eventDate).toBeInstanceOf(Date)
    expect(result.eventDate.getFullYear()).toBe(2026)
    expect(result.eventDate.getMonth()).toBe(4) // May = 4 (zero-indexed)
  })

  it('selects the widest 16:9 image as imageUrl', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.imageUrl).toBe('https://cdn.tm.com/large.jpg')
  })

  it('falls back to first image if no 16:9 available', () => {
    const event: RawTicketmasterEvent = {
      ...FIXTURE_EVENT,
      images: [{ url: 'https://cdn.tm.com/only.jpg', ratio: '4_3', width: 320, height: 240 }],
    }
    const result = parseTicketmasterEvent(event)
    expect(result.imageUrl).toBe('https://cdn.tm.com/only.jpg')
  })

  it('maps ticketUrl', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.ticketUrl).toBe('https://www.ticketmaster.com/event/tm-123')
  })

  it('maps priceMin in THB', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.priceMin).toBe(500)
  })

  it('sets priceMin to null when no priceRanges', () => {
    const event: RawTicketmasterEvent = { ...FIXTURE_EVENT, priceRanges: undefined }
    const result = parseTicketmasterEvent(event)
    expect(result.priceMin).toBeNull()
  })

  it('maps genre from classifications', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    expect(result.genre).toBe('Jazz')
  })

  it('sets genre to null when no classifications', () => {
    const event: RawTicketmasterEvent = { ...FIXTURE_EVENT, classifications: undefined }
    const result = parseTicketmasterEvent(event)
    expect(result.genre).toBeNull()
  })

  it('sets expiresAt 6 hours after fetchedAt', () => {
    const result = parseTicketmasterEvent(FIXTURE_EVENT)
    const diffMs = result.expiresAt.getTime() - result.fetchedAt.getTime()
    // Allow ±1 second tolerance for test execution time
    expect(diffMs).toBeGreaterThanOrEqual(6 * 60 * 60 * 1000 - 1000)
    expect(diffMs).toBeLessThanOrEqual(6 * 60 * 60 * 1000 + 1000)
  })
})

describe('getStaticFestivalFallback', () => {
  it('returns an array', () => {
    const result = getStaticFestivalFallback()
    expect(Array.isArray(result)).toBe(true)
  })

  it('includes Songkran in April', () => {
    const result = getStaticFestivalFallback()
    const songkran = result.find((e) => e.title.toLowerCase().includes('songkran'))
    expect(songkran).toBeDefined()
    if (songkran) {
      expect(songkran.eventDate.getMonth()).toBe(3) // April = 3
    }
  })

  it('includes Loi Krathong in November', () => {
    const result = getStaticFestivalFallback()
    const loiKrathong = result.find((e) => e.title.toLowerCase().includes('loi krathong'))
    expect(loiKrathong).toBeDefined()
    if (loiKrathong) {
      expect(loiKrathong.eventDate.getMonth()).toBe(10) // November = 10
    }
  })

  it('each festival has required fields', () => {
    const result = getStaticFestivalFallback()
    for (const festival of result) {
      expect(festival.externalId).toBeTruthy()
      expect(festival.title).toBeTruthy()
      expect(festival.eventDate).toBeInstanceOf(Date)
      expect(festival.expiresAt).toBeInstanceOf(Date)
    }
  })
})

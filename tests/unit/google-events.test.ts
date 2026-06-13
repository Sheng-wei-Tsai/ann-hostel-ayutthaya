import { describe, it, expect } from 'vitest'
import {
  parseGoogleEvent,
  parseGoogleEventDate,
  serpApiQueries,
  type RawGoogleEvent,
} from '@/lib/google-events'

// Fixture matching SerpApi google_events `events_results[]` shape.
const FIXTURE: RawGoogleEvent = {
  title: 'Wonderfruit Festival',
  date: { start_date: 'Dec 12', when: 'Fri, Dec 12, 4 – 11 PM' },
  address: ['The Fields at Siam Country Club', 'Pattaya, Chonburi, Thailand'],
  link: 'https://www.google.com/search?q=wonderfruit',
  description: 'Arts and music festival.',
  ticket_info: [
    { source: 'Eventpop', link: 'https://eventpop.me/e/wonderfruit', link_type: 'tickets' },
  ],
  venue: { name: 'The Fields', rating: 4.8, reviews: 120, link: 'https://maps.google.com/x' },
  thumbnail: 'https://serpapi.com/thumb.jpg',
  image: 'https://serpapi.com/large.jpg',
}

// Fixed reference time so year-rollover logic is deterministic.
// Local construction (noon) keeps getDate()/getMonth() stable across machine timezones.
const NOW = new Date(2026, 4, 29, 12, 0, 0) // 29 May 2026

describe('parseGoogleEventDate', () => {
  it('attaches the current year to a bare "Mon D" date', () => {
    const d = parseGoogleEventDate('Dec 12', NOW)
    expect(d?.getFullYear()).toBe(2026)
    expect(d?.getMonth()).toBe(11) // December
    expect(d?.getDate()).toBe(12)
  })

  it('strips a weekday prefix', () => {
    const d = parseGoogleEventDate('Sat, Dec 6', NOW)
    expect(d?.getMonth()).toBe(11)
    expect(d?.getDate()).toBe(6)
  })

  it('uses only the start of a range', () => {
    const d = parseGoogleEventDate('Dec 5 – 7', NOW)
    expect(d?.getMonth()).toBe(11)
    expect(d?.getDate()).toBe(5)
  })

  it('rolls a past month into next year (upcoming events)', () => {
    // "Jan 5" relative to late-May 2026 is in the past → should be Jan 2027
    const d = parseGoogleEventDate('Jan 5', NOW)
    expect(d?.getFullYear()).toBe(2027)
    expect(d?.getMonth()).toBe(0)
  })

  it('handles Today and Tomorrow', () => {
    const today = parseGoogleEventDate('Today', NOW)
    const tomorrow = parseGoogleEventDate('Tomorrow', NOW)
    expect(today?.getDate()).toBe(29)
    expect(tomorrow?.getDate()).toBe(30)
  })

  it('returns null for an unparseable string', () => {
    expect(parseGoogleEventDate('whenever', NOW)).toBeNull()
  })
})

describe('parseGoogleEvent', () => {
  it('maps title', () => {
    expect(parseGoogleEvent(FIXTURE, NOW)?.title).toBe('Wonderfruit Festival')
  })

  it('builds a deterministic external id prefixed ge_', () => {
    const a = parseGoogleEvent(FIXTURE, NOW)
    const b = parseGoogleEvent(FIXTURE, NOW)
    expect(a?.externalId).toMatch(/^ge_/)
    expect(a?.externalId).toBe(b?.externalId)
  })

  it('prefers full image over thumbnail', () => {
    expect(parseGoogleEvent(FIXTURE, NOW)?.imageUrl).toBe('https://serpapi.com/large.jpg')
  })

  it('falls back to thumbnail when no image', () => {
    const e = parseGoogleEvent({ ...FIXTURE, image: undefined }, NOW)
    expect(e?.imageUrl).toBe('https://serpapi.com/thumb.jpg')
  })

  it('uses the first ticket link as ticketUrl', () => {
    expect(parseGoogleEvent(FIXTURE, NOW)?.ticketUrl).toBe('https://eventpop.me/e/wonderfruit')
  })

  it('falls back to the result link when no ticket_info', () => {
    const e = parseGoogleEvent({ ...FIXTURE, ticket_info: [] }, NOW)
    expect(e?.ticketUrl).toBe('https://www.google.com/search?q=wonderfruit')
  })

  it('maps venue name', () => {
    expect(parseGoogleEvent(FIXTURE, NOW)?.venue).toBe('The Fields')
  })

  it('detects Ayutthaya in the address', () => {
    const e = parseGoogleEvent(
      { ...FIXTURE, address: ['Wat Mahathat', 'Ayutthaya, Thailand'] },
      NOW,
    )
    expect(e?.city).toBe('Ayutthaya')
  })

  it('defaults city to Bangkok', () => {
    expect(parseGoogleEvent(FIXTURE, NOW)?.city).toBe('Bangkok')
  })

  it('returns null when the date cannot be parsed', () => {
    const e = parseGoogleEvent({ ...FIXTURE, date: { start_date: 'whenever', when: '' } }, NOW)
    expect(e).toBeNull()
  })

  it('sets a 6-hour TTL', () => {
    const e = parseGoogleEvent(FIXTURE, NOW)!
    const diff = e.expiresAt.getTime() - e.fetchedAt.getTime()
    expect(diff).toBe(6 * 60 * 60 * 1000)
  })
})

// ─── serpApiQueries ───────────────────────────────────────────────────────────
// 3 queries per daily cron run: two fixed + one rotating slot. ~90 calls/month,
// inside SerpApi's free 100/month quota, while widening category coverage.

describe('serpApiQueries', () => {
  it('returns exactly three queries', () => {
    expect(serpApiQueries(new Date(Date.UTC(2026, 5, 13)))).toHaveLength(3)
  })

  it('keeps the two fixed local queries first', () => {
    const [a, b] = serpApiQueries(new Date(Date.UTC(2026, 5, 13)))
    expect(a).toMatch(/Ayutthaya/)
    expect(b).toMatch(/Bangkok/)
  })

  it('rotates the third slot deterministically by UTC date', () => {
    const day1 = serpApiQueries(new Date(Date.UTC(2026, 5, 13)))[2]
    const day2 = serpApiQueries(new Date(Date.UTC(2026, 5, 14)))[2]
    const sameDay = serpApiQueries(new Date(Date.UTC(2026, 5, 13, 23)))[2]
    expect(day1).not.toBe(day2)
    expect(sameDay).toBe(day1)
  })

  it('cycles through the full rotation pool', () => {
    const seen = new Set<string>()
    for (let d = 1; d <= 8; d++) {
      seen.add(serpApiQueries(new Date(Date.UTC(2026, 5, d)))[2]!)
    }
    expect(seen.size).toBeGreaterThanOrEqual(4)
  })
})

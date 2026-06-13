import { describe, it, expect } from 'vitest'
import {
  buildTatEvent,
  filterUpcomingTatEvents,
  rankTatEvents,
  parseTatPlace,
  normalizeTatCategory,
  haversineKm,
  type RawTatEvent,
  type RawTatPlace,
} from '@/lib/tat'
import eventsTh from '../fixtures/events/tat-events-th.json'
import detailEn from '../fixtures/events/tat-event-detail-en.json'
import places from '../fixtures/events/tat-places.json'

// ─── TAT Data API v2 adapter ──────────────────────────────────────────────────
// Fixtures captured from LIVE responses (2026-06-13). Live quirks encoded here:
// - The events catalogue is Thai-only; EN exists only on the /events/{id} detail.
// - List filters (provinceId, geo, upcoming) are ignored server-side — we filter
//   by keyword (อยุธยา/กรุงเทพ) and by date client-side.
// - places return placeId/latitude/longitude as STRINGS and distance in metres.

const TH = eventsTh.data as unknown as RawTatEvent[]
const EN_DETAIL = detailEn as unknown as RawTatEvent
const PLACES = places.data as unknown as RawTatPlace[]

const NOW = new Date('2026-06-13T00:00:00.000Z')

describe('filterUpcomingTatEvents', () => {
  it('keeps running and future events, drops finished ones', () => {
    const upcoming = filterUpcomingTatEvents(TH, NOW)
    const ids = upcoming.map((e) => e.eventId)
    expect(ids).toContain(36828)   // future
    expect(ids).not.toContain(30001) // ended in January
  })

  it('keeps an event still running today (endDate in the future of a past start)', () => {
    const running = { ...TH[1]!, startDate: '2026-06-01T17:00:00.000Z', endDate: '2026-06-20T17:00:00.000Z' }
    expect(filterUpcomingTatEvents([running], NOW)).toHaveLength(1)
  })

  it('sorts by start date ascending', () => {
    const upcoming = filterUpcomingTatEvents(TH, new Date('2026-05-01T00:00:00.000Z'))
    const dates = upcoming.map((e) => new Date(e.startDate!).getTime())
    expect(dates).toEqual([...dates].sort((a, b) => a - b))
  })
})

describe('rankTatEvents', () => {
  const NOW2 = new Date('2026-06-13T00:00:00.000Z')
  const mk = (id: number, provinceId: number, start: string): RawTatEvent => ({
    eventId: id,
    name: `Event ${id}`,
    startDate: start,
    location: { province: { provinceId, name: String(provinceId) } },
  })

  it('puts Ayutthaya first, Bangkok second, rest after — each by date', () => {
    const rows = [
      mk(1, 500, '2026-07-01T00:00:00.000Z'),  // other province, early
      mk(2, 219, '2026-08-01T00:00:00.000Z'),  // Bangkok, late
      mk(3, 229, '2026-09-01T00:00:00.000Z'),  // Ayutthaya, latest
      mk(4, 219, '2026-07-15T00:00:00.000Z'),  // Bangkok, earlier
    ]
    const ranked = rankTatEvents(rows, NOW2)
    expect(ranked.map((e) => e.eventId)).toEqual([3, 4, 2, 1])
  })

  it('drops finished events before ranking', () => {
    const ranked = rankTatEvents([mk(9, 229, '2026-01-01T00:00:00.000Z')], NOW2)
    expect(ranked).toHaveLength(0)
  })
})

describe('buildTatEvent', () => {
  it('uses Thai list row as canonical and EN detail for translations', () => {
    const e = buildTatEvent(TH[0]!, EN_DETAIL)
    expect(e).not.toBeNull()
    expect(e!.externalId).toBe('tat-36828')
    expect(e!.data.titleTh).toBe('งานเปิดโลกทัศน์วัฒนธรรมริมสายน้ำ 2569')
    expect(e!.data.titleEn).toBe('Riverside Culture Festival 2026')
    expect(e!.data.descriptionTh).toContain('ริมแม่น้ำ')
    expect(e!.data.descriptionEn).toContain('Riverside')
    expect(e!.data.city).toBe('Phra Nakhon Si Ayutthaya') // EN province name preferred
    expect(e!.data.imageUrl).toBe('https://dmc.tatdataapi.io/assets/de9a16d0-riverside.jpeg')
    // EN public page preferred for international guests
    expect(e!.data.ticketUrl).toContain('www.tourismthailand.org')
  })

  it('falls back to the Thai name when no EN detail exists', () => {
    const e = buildTatEvent(TH[1]!, null)
    expect(e).not.toBeNull()
    expect(e!.data.titleEn).toBe('Bangkok Pride Festival 2026: PATCH THE WORLD WITH PRIDE')
    expect(e!.data.titleTh).toBe('Bangkok Pride Festival 2026: PATCH THE WORLD WITH PRIDE')
    expect(e!.data.imageUrl).toBeUndefined() // no thumb — render layer applies category fallback
  })

  it('rejects non-image asset links (.html pages on the TAT CDN)', () => {
    const htmlAsset = { ...TH[0]!, thumbnailUrl: 'https://dmc.tatdataapi.io/assets/a3805a01.html' }
    expect(buildTatEvent(htmlAsset, null)!.data.imageUrl).toBeUndefined()
    const place = { ...PLACES[0]!, thumbnailUrl: ['https://dmc.tatdataapi.io/assets/x.html'] }
    expect(parseTatPlace(place)!.imageUrl).toBeNull()
  })

  it('rejects Google Maps tile thumbnails on events too', () => {
    const tile = { ...TH[0]!, thumbnailUrl: 'https://www.google.com/maps/vt/data=abc' }
    expect(buildTatEvent(tile, EN_DETAIL)!.data.imageUrl).toBe('https://dmc.tatdataapi.io/assets/de9a16d0-riverside-en.jpeg')
    expect(buildTatEvent(tile, null)!.data.imageUrl).toBeUndefined()
  })

  it('takes detail images when the list row has none', () => {
    const e = buildTatEvent({ ...TH[0]!, thumbnailUrl: null }, EN_DETAIL)
    expect(e!.data.imageUrl).toBe('https://dmc.tatdataapi.io/assets/de9a16d0-riverside-en.jpeg')
  })

  it('rejects rows without a name or start date', () => {
    expect(buildTatEvent({ ...TH[0]!, name: '' }, null)).toBeNull()
    expect(buildTatEvent({ ...TH[0]!, startDate: null }, null)).toBeNull()
  })
})

describe('normalizeTatCategory', () => {
  it('maps EN and TH category labels onto the site enum', () => {
    expect(normalizeTatCategory('Festival and Event')).toBe('festival')
    expect(normalizeTatCategory('เทศกาล')).toBe('festival')
    expect(normalizeTatCategory('ประเพณีและวัฒนธรรม')).toBe('cultural')
    expect(normalizeTatCategory('Art & Exhibition')).toBe('exhibition')
    expect(normalizeTatCategory('Sports')).toBe('sports')
    expect(normalizeTatCategory(undefined)).toBe('cultural')
  })
})

describe('parseTatPlace', () => {
  it('parses live string-typed ids/coords and computes hostel distance locally', () => {
    const p = parseTatPlace(PLACES[0]!)
    expect(p).not.toBeNull()
    expect(p!.externalId).toBe('tat-place-7713')
    expect(p!.latitude).toBeCloseTo(14.3556, 4)
    expect(p!.imageUrl).toBe('https://cms.tatdataapi.io/images/wat-phra-si-sanphet.jpg')
    // Hostel (14.3570, 100.5777) → (14.3556, 100.5586) ≈ 2.1 km
    expect(p!.distanceKm).toBeGreaterThan(1.5)
    expect(p!.distanceKm).toBeLessThan(2.6)
  })

  it('rejects places without coordinates or a name', () => {
    expect(parseTatPlace(PLACES[1]!)).toBeNull()
  })

  it('drops non-CDN thumbnails (live data contains Google Maps tile URLs)', () => {
    const withTile = {
      ...PLACES[0]!,
      thumbnailUrl: ['https://www.google.com/maps/vt/data=abc123'],
    }
    expect(parseTatPlace(withTile)!.imageUrl).toBeNull()
  })
})

describe('haversineKm', () => {
  it('measures known distances within tolerance', () => {
    const d = haversineKm(14.357, 100.5777, 13.7563, 100.5018)
    expect(d).toBeGreaterThan(60)
    expect(d).toBeLessThan(75)
  })

  it('is zero for identical points', () => {
    expect(haversineKm(14.357, 100.5777, 14.357, 100.5777)).toBeCloseTo(0, 6)
  })
})

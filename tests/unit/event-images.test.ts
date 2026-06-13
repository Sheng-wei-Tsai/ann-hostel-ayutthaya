import { describe, it, expect } from 'vitest'
import { resolveEventImage, categoryFallbackImage, isRevalidatableImageUrl } from '@/lib/event-images'
import { buildImageQuery } from '@/lib/wikimedia-image'

// ─── resolveEventImage ────────────────────────────────────────────────────────
// Guarantee: every event card has an image. Source photo wins, then Wikimedia,
// then a local category-toned fallback — never null.

describe('resolveEventImage', () => {
  it('prefers the source image when present', () => {
    const r = resolveEventImage({
      sourceUrl: 'https://cdn.example.com/a.jpg',
      wikimediaUrl: 'https://commons.wikimedia.org/b.jpg',
      category: 'festival',
    })
    expect(r).toEqual({ url: 'https://cdn.example.com/a.jpg', imageSource: 'source' })
  })

  it('falls back to Wikimedia when source is missing', () => {
    const r = resolveEventImage({
      sourceUrl: null,
      wikimediaUrl: 'https://commons.wikimedia.org/b.jpg',
      category: 'festival',
    })
    expect(r).toEqual({ url: 'https://commons.wikimedia.org/b.jpg', imageSource: 'wikimedia' })
  })

  it('falls back to a local category image when both are missing', () => {
    const r = resolveEventImage({ sourceUrl: null, wikimediaUrl: null, category: 'market' })
    expect(r.imageSource).toBe('fallback')
    expect(r.url).toMatch(/^\/photos\/places\/.+\.webp$/)
  })

  it('never returns an empty url, even with unknown category', () => {
    const r = resolveEventImage({ sourceUrl: null, wikimediaUrl: null, category: 'quantum-rave' })
    expect(r.url.length).toBeGreaterThan(0)
    expect(r.imageSource).toBe('fallback')
  })

  it('treats empty-string urls as missing', () => {
    const r = resolveEventImage({ sourceUrl: '', wikimediaUrl: '', category: null })
    expect(r.imageSource).toBe('fallback')
  })
})

describe('categoryFallbackImage', () => {
  it('maps known categories to distinct local photos', () => {
    const festival = categoryFallbackImage('festival')
    const market = categoryFallbackImage('market')
    const concert = categoryFallbackImage('concert')
    expect(festival).not.toBe(market)
    expect(market).not.toBe(concert)
    for (const url of [festival, market, concert]) {
      expect(url).toMatch(/^\/photos\/places\//)
    }
  })

  it('is case-insensitive and tolerates cachedEvents genre strings', () => {
    expect(categoryFallbackImage('Music')).toBe(categoryFallbackImage('concert'))
    expect(categoryFallbackImage('FESTIVAL')).toBe(categoryFallbackImage('festival'))
  })

  it('returns the default image for null/unknown', () => {
    expect(categoryFallbackImage(null)).toBe(categoryFallbackImage('something-unknown'))
  })
})

// ─── buildImageQuery venue precision ─────────────────────────────────────────
// A venue-anchored Wikimedia search returns on-topic photos far more often than
// "<title> Thailand <city>" — the loose query was the broken-image source.

describe('buildImageQuery', () => {
  it('anchors the search on the venue when one is known', () => {
    const q = buildImageQuery('Loi Krathong', 'festival', 'Ayutthaya', 'Wat Mahathat')
    expect(q).toContain('Wat Mahathat')
    expect(q).toContain('Loi Krathong')
  })

  it('keeps the category-hint + city query when venue is absent', () => {
    const q = buildImageQuery('Loi Krathong', 'festival', 'Ayutthaya')
    expect(q).toContain('festival')
    expect(q).toContain('Ayutthaya')
  })

  it('ignores empty venue strings', () => {
    const q = buildImageQuery('Loi Krathong', 'festival', 'Ayutthaya', '')
    expect(q).toContain('Ayutthaya')
  })
})

describe('isRevalidatableImageUrl', () => {
  it('flags Wikimedia-hosted images for periodic re-validation', () => {
    expect(isRevalidatableImageUrl('https://upload.wikimedia.org/wikipedia/commons/thumb/a.jpg')).toBe(true)
    expect(isRevalidatableImageUrl('https://commons.wikimedia.org/w/thumb.php?f=a.jpg')).toBe(true)
  })

  it('trusts official source CDNs and local fallbacks', () => {
    expect(isRevalidatableImageUrl('https://dmc.tatdataapi.io/assets/x.jpeg')).toBe(false)
    expect(isRevalidatableImageUrl('/photos/places/wat-mahathat.webp')).toBe(false)
    expect(isRevalidatableImageUrl(null)).toBe(false)
  })
})

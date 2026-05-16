import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'

vi.mock('server-only', () => ({}))

describe('google-places', () => {
  beforeEach(() => {
    vi.stubEnv('GOOGLE_PLACES_API_KEY', 'test-key-abc')
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('getPlaceDetails returns null on network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network'))
    const { getPlaceDetails } = await import('@/lib/google-places')
    expect(await getPlaceDetails('ChIJtest')).toBeNull()
  })

  it('getPlaceDetails returns null on non-ok response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(null, { status: 403 }),
    )
    const { getPlaceDetails } = await import('@/lib/google-places')
    expect(await getPlaceDetails('ChIJtest')).toBeNull()
  })

  it('getPlaceDetails parses response correctly', async () => {
    const payload = {
      displayName: { text: 'Test Hostel', languageCode: 'en' },
      formattedAddress: '77/5, Ayutthaya',
      location: { latitude: 14.3569, longitude: 100.568 },
      rating: 4.8,
      userRatingCount: 120,
    }
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(payload), { status: 200 }),
    )
    const { getPlaceDetails } = await import('@/lib/google-places')
    const result = await getPlaceDetails('ChIJtest')
    expect(result).not.toBeNull()
    expect(result?.rating).toBe(4.8)
    expect(result?.placeId).toBe('ChIJtest')
  })

  it('getPlacePhotos returns empty array on error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('timeout'))
    const { getPlacePhotos } = await import('@/lib/google-places')
    expect(await getPlacePhotos('ChIJtest')).toEqual([])
  })

  it('getPlaceReviews returns empty array on non-ok response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(null, { status: 429 }),
    )
    const { getPlaceReviews } = await import('@/lib/google-places')
    expect(await getPlaceReviews('ChIJtest')).toEqual([])
  })

  it('getWalkingDistances returns empty array for no destinations', async () => {
    const { getWalkingDistances } = await import('@/lib/google-places')
    expect(await getWalkingDistances(14.3569, 100.568, [])).toEqual([])
  })
})

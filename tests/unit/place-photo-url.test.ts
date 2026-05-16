import { describe, it, expect } from 'vitest'
import { buildPlacePhotoUrl } from '@/lib/place-photo-url'

describe('buildPlacePhotoUrl', () => {
  it('returns null for empty string', () => {
    expect(buildPlacePhotoUrl('')).toBeNull()
  })

  it('returns null for null', () => {
    expect(buildPlacePhotoUrl(null)).toBeNull()
  })

  it('returns null for undefined', () => {
    expect(buildPlacePhotoUrl(undefined)).toBeNull()
  })

  it('builds proxy URL with encoded name and default width', () => {
    const url = buildPlacePhotoUrl('places/abc123/photos/xyz789')
    expect(url).toBe('/api/place-photo?name=places%2Fabc123%2Fphotos%2Fxyz789&w=800')
  })

  it('respects custom width', () => {
    const url = buildPlacePhotoUrl('places/abc/photos/def', 400)
    expect(url).toBe('/api/place-photo?name=places%2Fabc%2Fphotos%2Fdef&w=400')
  })

  it('encodes slashes in photo name', () => {
    const url = buildPlacePhotoUrl('places/ChIJx/photos/AUc')
    expect(url).not.toContain('/places/ChIJx')
    expect(url).toContain('name=places%2FChIJx%2Fphotos%2FAUc')
  })
})

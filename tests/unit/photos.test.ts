import { describe, it, expect } from 'vitest'
import { ROOM_PHOTOS, COMMON_PHOTOS } from '@/lib/photos'

describe('ROOM_PHOTOS manifest', () => {
  it('contains male-dorm and female-dorm entries', () => {
    expect(ROOM_PHOTOS['male-dorm']).toBeDefined()
    expect(ROOM_PHOTOS['female-dorm']).toBeDefined()
  })

  it('each room has a hero image path', () => {
    for (const [, photos] of Object.entries(ROOM_PHOTOS)) {
      expect(photos.hero).toMatch(/^\/photos\//)
      expect(photos.hero).toMatch(/\.webp$/)
    }
  })

  it('each room has at least 3 gallery images', () => {
    for (const [slug, photos] of Object.entries(ROOM_PHOTOS)) {
      expect(photos.gallery.length, `${slug} gallery`).toBeGreaterThanOrEqual(3)
    }
  })

  it('all gallery paths are WebP under /photos/', () => {
    for (const [, photos] of Object.entries(ROOM_PHOTOS)) {
      for (const path of photos.gallery) {
        expect(path).toMatch(/^\/photos\//)
        expect(path).toMatch(/\.webp$/)
      }
    }
  })

  it('no duplicate paths within a room gallery', () => {
    for (const [slug, photos] of Object.entries(ROOM_PHOTOS)) {
      const unique = new Set(photos.gallery)
      expect(unique.size, `${slug} has duplicate gallery paths`).toBe(photos.gallery.length)
    }
  })
})

describe('COMMON_PHOTOS manifest', () => {
  it('has an exteriorHero path', () => {
    expect(COMMON_PHOTOS.exteriorHero).toMatch(/^\/photos\//)
  })

  it('has at least 2 exterior photos', () => {
    expect(COMMON_PHOTOS.exterior.length).toBeGreaterThanOrEqual(2)
  })

  it('all paths are WebP under /photos/', () => {
    const paths = [
      COMMON_PHOTOS.exteriorHero,
      ...COMMON_PHOTOS.exterior,
      COMMON_PHOTOS.selfCheckinKeys,
      COMMON_PHOTOS.bathroom,
      COMMON_PHOTOS.shower,
      COMMON_PHOTOS.lockers,
    ]
    for (const path of paths) {
      expect(path).toMatch(/^\/photos\//)
      expect(path).toMatch(/\.webp$/)
    }
  })
})

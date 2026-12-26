import { readFileSync, statSync } from 'node:fs'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'

// The globe loads one colour map plus the specular map on every home-page visit.
const source = readFileSync('src/components/marketing/globe-hero/EarthGlobe.tsx', 'utf8')
const textures = [...new Set(source.match(/\/assets\/3d\/[\w.-]+/g))]

const BUDGETS: [name: string, maxWidth: number, maxKb: number][] = [
  ['earth-4k', 4096, 650],
  ['earth-2k', 2048, 200],
  ['earth-1k', 1024, 50],
  ['earth-specular', 2048, 120],
]

describe('globe textures', () => {
  it.each(BUDGETS)('%s stays within its size budget', async (name, maxWidth, maxKb) => {
    const path = textures.find(t => t.includes(`${name}.`))
    expect(path).toBeDefined()
    const { width, height } = await sharp(`public${path}`).metadata()
    expect(width).toBeLessThanOrEqual(maxWidth)
    expect(width).toBe(height! * 2) // equirectangular, or the map is distorted
    expect(statSync(`public${path}`).size / 1024).toBeLessThanOrEqual(maxKb)
  })
})

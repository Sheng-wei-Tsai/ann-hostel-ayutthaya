import { describe, it, expect } from 'vitest'
import { deriveCapability } from '@/components/marketing/globe-hero/useDeviceCapability'

// ─── deriveCapability ─────────────────────────────────────────────────────────
// Pure render-tuning decision: maps raw device signals to globe quality hints.

describe('deriveCapability', () => {
  it('uses the cheap path on mobile', () => {
    const c = deriveCapability({ innerWidth: 390, cores: 6, prefersReducedMotion: false, webglOk: true })
    expect(c.isMobile).toBe(true)
    expect(c.dprMax).toBe(1.5)
    expect(c.antialias).toBe(false)
    expect(c.starCount).toBe(800)
    expect(c.textureSize).toBe('2k')
    expect(c.sphereSegments).toBe(48)
  })

  it('uses the rich path on a high-core desktop', () => {
    const c = deriveCapability({ innerWidth: 1440, cores: 12, prefersReducedMotion: false, webglOk: true })
    expect(c.isMobile).toBe(false)
    expect(c.dprMax).toBe(2)
    expect(c.antialias).toBe(true)
    expect(c.starCount).toBe(2000)
    expect(c.textureSize).toBe('4k')
    expect(c.sphereSegments).toBe(80)
  })

  it('drops antialias and texture quality for reduced-motion', () => {
    const c = deriveCapability({ innerWidth: 1440, cores: 12, prefersReducedMotion: true, webglOk: true })
    expect(c.antialias).toBe(false)
    expect(c.textureSize).toBe('1k')
    expect(c.sphereSegments).toBe(48)
  })

  it('reports canRender3D=false when WebGL is unavailable', () => {
    const c = deriveCapability({ innerWidth: 1440, cores: 12, prefersReducedMotion: false, webglOk: false })
    expect(c.canRender3D).toBe(false)
    expect(c.textureSize).toBe('1k')
  })

  it('treats a quad-core desktop as mid-range (2k texture, 64 segments)', () => {
    const c = deriveCapability({ innerWidth: 1440, cores: 4, prefersReducedMotion: false, webglOk: true })
    expect(c.textureSize).toBe('2k')
    expect(c.sphereSegments).toBe(64)
    expect(c.dprMax).toBe(2)
  })
})

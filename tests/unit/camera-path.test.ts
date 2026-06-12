import { describe, it, expect } from 'vitest'
import {
  monotoneCubic,
  cameraPose,
  globeYRotation,
  overlayOpacity,
  phase3Progress,
  markerVisibility,
  THAILAND_Y_ROT,
} from '@/components/marketing/globe-hero/cameraPath'

// ─── cameraPath ───────────────────────────────────────────────────────────────
// The globe fly-in must be a pure, deterministic function of scroll progress:
// reversible when scrubbing backwards, C1-continuous (no visible kinks at the
// old phase boundaries 0.33 / 0.66), and free of overshoot (monotone data stays
// monotone — the camera never pulls back mid-dive).

const KNOTS = [0, 0.33, 0.66, 1]

function numericDerivative(f: (t: number) => number, t: number, h = 1e-4): number {
  return (f(t + h) - f(t - h)) / (2 * h)
}

describe('monotoneCubic', () => {
  const dist = monotoneCubic(KNOTS, [5.5, 3.4, 1.7, 1.08])

  it('passes through every knot exactly', () => {
    expect(dist(0)).toBeCloseTo(5.5, 10)
    expect(dist(0.33)).toBeCloseTo(3.4, 10)
    expect(dist(0.66)).toBeCloseTo(1.7, 10)
    expect(dist(1)).toBeCloseTo(1.08, 10)
  })

  it('preserves monotonicity — never overshoots between knots', () => {
    let prev = dist(0)
    for (let i = 1; i <= 500; i++) {
      const v = dist(i / 500)
      expect(v).toBeLessThanOrEqual(prev + 1e-9)
      prev = v
    }
  })

  it('is C1-continuous at interior knots (no derivative kink)', () => {
    for (const knot of [0.33, 0.66]) {
      const left  = numericDerivative(dist, knot - 2e-4)
      const right = numericDerivative(dist, knot + 2e-4)
      // Fritsch–Carlson derivative is continuous; slopes just either side of a
      // knot may differ only by the curvature over the 4e-4 window.
      expect(Math.abs(left - right)).toBeLessThan(0.1)
    }
  })

  it('clamps outside the knot domain', () => {
    expect(dist(-0.5)).toBeCloseTo(5.5, 10)
    expect(dist(1.5)).toBeCloseTo(1.08, 10)
  })
})

describe('cameraPose', () => {
  it('matches the tuned waypoints at the old phase boundaries', () => {
    expect(cameraPose(0)).toMatchObject({ dist: 5.5, altY: 0.5, fov: 42, lookBlend: 0 })
    const mid = cameraPose(0.33)
    expect(mid.dist).toBeCloseTo(3.4, 10)
    expect(mid.fov).toBeCloseTo(38, 10)
    const dive = cameraPose(0.66)
    expect(dive.dist).toBeCloseTo(1.7, 10)
    expect(dive.fov).toBeCloseTo(28, 10)
    expect(dive.lookBlend).toBeCloseTo(0.75, 10)
    const end = cameraPose(1)
    expect(end.dist).toBeCloseTo(1.08, 10)
    expect(end.altY).toBeCloseTo(0.01, 10)
    expect(end.fov).toBeCloseTo(18, 10)
    expect(end.lookBlend).toBeCloseTo(0.98, 10)
  })

  it('dives monotonically — dist and fov only shrink, lookBlend only grows', () => {
    let prev = cameraPose(0)
    for (let i = 1; i <= 200; i++) {
      const pose = cameraPose(i / 200)
      expect(pose.dist).toBeLessThanOrEqual(prev.dist + 1e-9)
      expect(pose.fov).toBeLessThanOrEqual(prev.fov + 1e-9)
      expect(pose.lookBlend).toBeGreaterThanOrEqual(prev.lookBlend - 1e-9)
      prev = pose
    }
  })

  it('is deterministic — same progress always yields the same pose', () => {
    expect(cameraPose(0.47)).toEqual(cameraPose(0.47))
  })
})

describe('globeYRotation', () => {
  it('starts at 0 (Americas) and settles on Thailand', () => {
    expect(globeYRotation(0)).toBe(0)
    expect(globeYRotation(0.45)).toBeCloseTo(THAILAND_Y_ROT, 10)
    expect(globeYRotation(1)).toBeCloseTo(THAILAND_Y_ROT, 10)
  })

  it('is monotonic and eases in gently (no snap at scroll start)', () => {
    let prev = 0
    for (let i = 1; i <= 200; i++) {
      const r = globeYRotation(i / 200)
      expect(r).toBeGreaterThanOrEqual(prev - 1e-9)
      prev = r
    }
    // smootherstep: derivative ≈ 0 at the very start
    expect(globeYRotation(0.005)).toBeLessThan(0.01)
  })
})

describe('overlayOpacity', () => {
  it('phase 1 fades in 0.05–0.12, holds, fades out by 0.33', () => {
    expect(overlayOpacity(1, 0)).toBe(0)
    expect(overlayOpacity(1, 0.085)).toBeCloseTo(0.5, 5)
    expect(overlayOpacity(1, 0.2)).toBe(1)
    expect(overlayOpacity(1, 0.29)).toBeCloseTo(0.5, 5)
    expect(overlayOpacity(1, 0.34)).toBe(0)
  })

  it('phase 2 fades in 0.35–0.42, holds, fades out by 0.63', () => {
    expect(overlayOpacity(2, 0.3)).toBe(0)
    expect(overlayOpacity(2, 0.385)).toBeCloseTo(0.5, 5)
    expect(overlayOpacity(2, 0.5)).toBe(1)
    expect(overlayOpacity(2, 0.59)).toBeCloseTo(0.5, 5)
    expect(overlayOpacity(2, 0.65)).toBe(0)
  })

  it('always stays within [0, 1]', () => {
    for (let i = 0; i <= 100; i++) {
      for (const phase of [1, 2] as const) {
        const o = overlayOpacity(phase, i / 100)
        expect(o).toBeGreaterThanOrEqual(0)
        expect(o).toBeLessThanOrEqual(1)
      }
    }
  })
})

describe('phase3Progress', () => {
  it('maps 0.66–1.0 onto 0–1, clamped', () => {
    expect(phase3Progress(0)).toBe(0)
    expect(phase3Progress(0.66)).toBe(0)
    expect(phase3Progress(0.83)).toBeCloseTo(0.5, 5)
    expect(phase3Progress(1)).toBe(1)
    expect(phase3Progress(1.2)).toBe(1)
  })
})

describe('markerVisibility', () => {
  it('appears during the mid-zoom and hands off before arrival', () => {
    expect(markerVisibility(0)).toBe(0)
    expect(markerVisibility(0.2)).toBe(0)
    expect(markerVisibility(0.325)).toBeCloseTo(0.5, 5)
    expect(markerVisibility(0.45)).toBe(1)
    expect(markerVisibility(0.63)).toBeCloseTo(0.5, 5)
    expect(markerVisibility(0.7)).toBe(0)
    expect(markerVisibility(1)).toBe(0)
  })
})

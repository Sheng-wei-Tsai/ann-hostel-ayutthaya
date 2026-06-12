// Pure scroll-progress → camera/globe motion mapping for the globe hero.
//
// Everything here is a deterministic function of progress p ∈ [0,1] so the
// fly-in is fully reversible when the user scrubs backwards. Interpolation is
// Fritsch–Carlson monotone cubic: C1-continuous through the tuned waypoints
// (no visible kink at the old phase boundaries 0.33 / 0.66) and guaranteed not
// to overshoot monotone data (the camera never pulls back mid-dive).

// Ayutthaya faces +Z after this Y rotation (see EarthGlobe for the derivation).
export const THAILAND_Y_ROT = 2.957

export interface CameraPose {
  /** Distance from globe centre along the Ayutthaya approach vector. */
  dist: number
  /** Extra camera altitude above the approach vector. */
  altY: number
  /** Perspective FOV — narrows like a zoom lens closing in. */
  fov: number
  /** 0 = look at globe centre, →1 = look at the Ayutthaya surface point. */
  lookBlend: number
}

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t
}

/**
 * Fritsch–Carlson monotone cubic interpolation through (knots, values).
 * Returns an evaluator clamped to the knot domain.
 */
export function monotoneCubic(knots: number[], values: number[]): (t: number) => number {
  const n = knots.length
  const h: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    const dx = (knots[i + 1] ?? 0) - (knots[i] ?? 0)
    h[i] = dx
    slope[i] = ((values[i + 1] ?? 0) - (values[i] ?? 0)) / dx
  }

  // Tangents: harmonic mean of neighbouring secants when same-signed, else 0.
  const m: number[] = [slope[0] ?? 0]
  for (let i = 1; i < n - 1; i++) {
    const s0 = slope[i - 1] ?? 0
    const s1 = slope[i] ?? 0
    if (s0 * s1 <= 0) {
      m[i] = 0
    } else {
      const h0 = h[i - 1] ?? 0
      const h1 = h[i] ?? 0
      const w1 = 2 * h1 + h0
      const w2 = h1 + 2 * h0
      m[i] = (w1 + w2) / (w1 / s0 + w2 / s1)
    }
  }
  m[n - 1] = slope[n - 2] ?? 0

  const first = values[0] ?? 0
  const lastV = values[n - 1] ?? 0
  const firstKnot = knots[0] ?? 0
  const lastKnot  = knots[n - 1] ?? 1

  return (t: number): number => {
    if (t <= firstKnot) return first
    if (t >= lastKnot) return lastV
    let i = 0
    while (i < n - 2 && t > (knots[i + 1] ?? 1)) i++
    const hi = h[i] ?? 1
    const x = (t - (knots[i] ?? 0)) / hi
    const x2 = x * x
    const x3 = x2 * x
    return (
      (values[i] ?? 0) * (2 * x3 - 3 * x2 + 1) +
      (m[i] ?? 0) * hi * (x3 - 2 * x2 + x) +
      (values[i + 1] ?? 0) * (-2 * x3 + 3 * x2) +
      (m[i + 1] ?? 0) * hi * (x3 - x2)
    )
  }
}

// Tuned waypoints at the old phase boundaries — visuals preserved, kinks gone.
const KNOTS = [0, 0.33, 0.66, 1]
const distAt      = monotoneCubic(KNOTS, [5.5, 3.4, 1.7, 1.08])
const altYAt      = monotoneCubic(KNOTS, [0.5, 0.2, 0.04, 0.01])
const fovAt       = monotoneCubic(KNOTS, [42, 38, 28, 18])
const lookBlendAt = monotoneCubic(KNOTS, [0, 0.05, 0.75, 0.98])

export function cameraPose(p: number): CameraPose {
  return { dist: distAt(p), altY: altYAt(p), fov: fovAt(p), lookBlend: lookBlendAt(p) }
}

/**
 * Globe Y rotation as a pure function of progress: Americas (0) eases to
 * Thailand by p = 0.45 with a smootherstep (zero velocity at both ends).
 */
export function globeYRotation(p: number): number {
  const t = clamp01(p / 0.45)
  const s = t * t * t * (t * (t * 6 - 15) + 10)
  return THAILAND_Y_ROT * s
}

/**
 * Opacity of the two text overlays.
 * Phase 1: fade in 0.05–0.12, hold to 0.25, fade out by 0.33.
 * Phase 2: fade in 0.35–0.42, hold to 0.55, fade out by 0.63.
 */
export function overlayOpacity(phase: 1 | 2, p: number): number {
  const [inStart, inEnd, outStart, outEnd] =
    phase === 1 ? [0.05, 0.12, 0.25, 0.33] : [0.35, 0.42, 0.55, 0.63]
  if (p < inStart || p >= outEnd) return 0
  if (p < inEnd) return (p - inStart) / (inEnd - inStart)
  if (p < outStart) return 1
  return 1 - (p - outStart) / (outEnd - outStart)
}

/**
 * Ayutthaya marker visibility: fades in during the mid-zoom (0.25–0.40) and
 * back out (0.58–0.68) before arrival — at close range the HTML label scaled
 * up to fill the whole screen.
 */
export function markerVisibility(p: number): number {
  if (p < 0.25 || p >= 0.68) return 0
  if (p < 0.4) return (p - 0.25) / 0.15
  if (p < 0.58) return 1
  return 1 - (p - 0.58) / 0.1
}

/** Arrival sequence progress: maps p ∈ [0.66, 1] onto [0, 1], clamped. */
export function phase3Progress(p: number): number {
  if (p >= 1) return 1
  return clamp01((p - 0.66) / 0.34)
}

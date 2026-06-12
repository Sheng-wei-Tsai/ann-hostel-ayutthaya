// Frame-rate-independent exponential smoothing.
// `base` is the fraction closed toward the target in one 60fps frame (the old
// per-frame lerp constant). At 120fps it closes less per frame, at 30fps more,
// so the perceived approach speed is identical across refresh rates.
export function smoothingAlpha(base: number, delta: number): number {
  return 1 - Math.pow(1 - base, delta * 60)
}

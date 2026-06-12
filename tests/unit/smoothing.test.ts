import { describe, it, expect } from 'vitest'
import { smoothingAlpha } from '@/components/marketing/globe-hero/smoothing'

// ─── smoothingAlpha ───────────────────────────────────────────────────────────
// Frame-rate-independent exponential smoothing. At 60fps the alpha must equal the
// old per-frame constant so the tuned feel is unchanged; other refresh rates are
// corrected so perceived speed stays constant.

describe('smoothingAlpha', () => {
  it('returns ≈ base at 60fps (parity with old fixed constants)', () => {
    expect(smoothingAlpha(0.18, 1 / 60)).toBeCloseTo(0.18, 10)
    expect(smoothingAlpha(0.055, 1 / 60)).toBeCloseTo(0.055, 10)
  })

  it('is monotonic in delta — more elapsed time closes more', () => {
    const a120 = smoothingAlpha(0.18, 1 / 120)
    const a60 = smoothingAlpha(0.18, 1 / 60)
    const a30 = smoothingAlpha(0.18, 1 / 30)
    expect(a120).toBeLessThan(a60)
    expect(a60).toBeLessThan(a30)
  })

  it('returns 0 when base is 0', () => {
    expect(smoothingAlpha(0, 1 / 60)).toBe(0)
    expect(smoothingAlpha(0, 1 / 30)).toBe(0)
  })

  it('stays within [0, 1)', () => {
    for (const delta of [1 / 120, 1 / 60, 1 / 30, 1 / 10]) {
      const a = smoothingAlpha(0.18, delta)
      expect(a).toBeGreaterThanOrEqual(0)
      expect(a).toBeLessThan(1)
    }
  })
})

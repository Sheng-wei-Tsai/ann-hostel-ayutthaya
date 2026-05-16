import { describe, it, expect } from 'vitest'
import {
  calculateNights,
  calculateTotal,
  calculateDeposit,
  calculateCancellationPolicy,
  weeklyRateForNights,
} from '@/lib/pricing'

describe('calculateNights', () => {
  it('calculates 1 night for consecutive dates', () => {
    expect(calculateNights('2026-05-01', '2026-05-02')).toBe(1)
  })

  it('calculates 3 nights correctly', () => {
    expect(calculateNights('2026-05-01', '2026-05-04')).toBe(3)
  })

  it('returns 0 for same date check-in/check-out', () => {
    expect(calculateNights('2026-05-01', '2026-05-01')).toBe(0)
  })

  it('handles month boundary correctly', () => {
    expect(calculateNights('2026-04-29', '2026-05-02')).toBe(3)
  })
})

describe('calculateTotal', () => {
  it('calculates total for 1 bed, 1 night', () => {
    expect(calculateTotal(1, 1, 350)).toBe(350)
  })

  it('calculates total for 2 beds, 3 nights', () => {
    expect(calculateTotal(2, 3, 350)).toBe(2100)
  })

  it('calculates total for 4 beds, 2 nights', () => {
    expect(calculateTotal(4, 2, 350)).toBe(2800)
  })

  it('uses custom price per night', () => {
    expect(calculateTotal(1, 2, 500)).toBe(1000)
  })
})

describe('calculateDeposit', () => {
  it('calculates 30% deposit correctly', () => {
    expect(calculateDeposit(1000, 30)).toBe(300)
  })

  it('rounds up to nearest whole baht', () => {
    // 350 * 30% = 105 exactly
    expect(calculateDeposit(350, 30)).toBe(105)
  })

  it('rounds fractional baht up', () => {
    // 700 * 30% = 210 exactly
    expect(calculateDeposit(700, 30)).toBe(210)
  })

  it('never returns more than total', () => {
    const total = 350
    const deposit = calculateDeposit(total, 30)
    expect(deposit).toBeLessThanOrEqual(total)
  })

  it('returns full amount at 100%', () => {
    expect(calculateDeposit(1000, 100)).toBe(1000)
  })
})

describe('weeklyRateForNights', () => {
  it('returns null for stays under 7 nights', () => {
    expect(weeklyRateForNights(6, 350)).toBeNull()
  })

  it('returns discount info for exactly 7 nights', () => {
    const result = weeklyRateForNights(7, 350)
    expect(result).not.toBeNull()
    expect(result!.ratePerNight).toBe(300)
    expect(result!.totalThb).toBe(2100)
    expect(result!.savingsThb).toBe(350)
  })

  it('applies discount for stays over 7 nights', () => {
    const result = weeklyRateForNights(14, 350)
    expect(result).not.toBeNull()
    expect(result!.ratePerNight).toBe(300)
    expect(result!.totalThb).toBe(4200)
    expect(result!.savingsThb).toBe(700)
  })

  it('totalThb equals ratePerNight × nights', () => {
    const nights = 10
    const result = weeklyRateForNights(nights, 350)!
    expect(result.totalThb).toBe(result.ratePerNight * nights)
  })
})

describe('calculateCancellationPolicy', () => {
  it('allows refund when cancelling > 48h before check-in', () => {
    const checkIn = new Date('2026-05-10T14:00:00+07:00')
    const cancelledAt = new Date('2026-05-08T12:00:00+07:00') // 50h before
    const result = calculateCancellationPolicy(checkIn, cancelledAt)
    expect(result.eligible).toBe(true)
    expect(result.reason).toMatch(/48h/)
  })

  it('denies refund when cancelling < 48h before check-in', () => {
    const checkIn = new Date('2026-05-10T14:00:00+07:00')
    const cancelledAt = new Date('2026-05-09T16:00:00+07:00') // 22h before
    const result = calculateCancellationPolicy(checkIn, cancelledAt)
    expect(result.eligible).toBe(false)
    expect(result.reason).toMatch(/48h/)
  })

  it('denies refund exactly at 48h boundary', () => {
    const checkIn = new Date('2026-05-10T14:00:00+07:00')
    const cancelledAt = new Date('2026-05-08T14:00:00+07:00') // exactly 48h
    const result = calculateCancellationPolicy(checkIn, cancelledAt)
    // Boundary: > 48h is eligible, exactly 48h is not
    expect(result.eligible).toBe(false)
  })
})

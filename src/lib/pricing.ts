// Pure pricing logic — no database, no side effects.

const HOURS_48 = 48 * 60 * 60 * 1000 // ms

/**
 * Number of nights between checkIn and checkOut (checkout day not counted).
 * Uses UTC to stay deterministic across server regions / DST.
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  const a = new Date(`${checkIn}T00:00:00Z`)
  const b = new Date(`${checkOut}T00:00:00Z`)
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86_400_000))
}

/**
 * Total charge for the stay: beds × nights × pricePerNight.
 */
export function calculateTotal(
  bedCount: number,
  nights: number,
  pricePerNightThb: number
): number {
  return bedCount * nights * pricePerNightThb
}

/**
 * Deposit amount (in whole baht, rounded up).
 * depositPercent: 0–100 integer.
 */
export function calculateDeposit(totalThb: number, depositPercent: number): number {
  return Math.ceil((totalThb * depositPercent) / 100)
}

export interface CancellationResult {
  eligible: boolean
  reason: string
}

/**
 * Cancellation policy:
 * - More than 48h before check-in → full deposit refund
 * - 48h or less before check-in → no refund
 */
export function calculateCancellationPolicy(
  checkIn: Date,
  cancelledAt: Date
): CancellationResult {
  const hoursUntilCheckIn = checkIn.getTime() - cancelledAt.getTime()

  if (hoursUntilCheckIn > HOURS_48) {
    return {
      eligible: true,
      reason: 'Cancelled more than 48h before check-in — full deposit refund.',
    }
  }

  return {
    eligible: false,
    reason: 'Cancelled within 48h of check-in — deposit is non-refundable.',
  }
}

/**
 * Build the full pricing breakdown for a booking.
 */
export function buildPricingBreakdown(
  bedCount: number,
  checkIn: string,
  checkOut: string,
  pricePerNightThb: number,
  depositPercent: number
): {
  nights: number
  bedCount: number
  pricePerNightThb: number
  effectiveRateThb: number
  subtotalThb: number
  depositThb: number
  balanceDueThb: number
  weeklyApplied: boolean
} {
  const nights = calculateNights(checkIn, checkOut)
  // Run weekly discount through the same authoritative helper the server uses
  // when it stores reservations.totalThb. UI and DB must stay in sync.
  const { effectiveRateThb, totalThb: subtotalThb, weeklyApplied } = calculateEffectiveTotal(
    bedCount,
    nights,
    pricePerNightThb,
  )
  const depositThb = calculateDeposit(subtotalThb, depositPercent)

  return {
    nights,
    bedCount,
    pricePerNightThb,
    effectiveRateThb,
    subtotalThb,
    depositThb,
    balanceDueThb: subtotalThb - depositThb,
    weeklyApplied,
  }
}

export type BuildPricingResult = ReturnType<typeof buildPricingBreakdown>

const WEEKLY_RATE_THB = 300
const WEEKLY_MIN_NIGHTS = 7

export function weeklyRateForNights(
  nights: number,
  standardRateThb: number
): { ratePerNight: number; totalThb: number; savingsThb: number } | null {
  if (nights < WEEKLY_MIN_NIGHTS) return null
  const totalThb = WEEKLY_RATE_THB * nights
  return {
    ratePerNight: WEEKLY_RATE_THB,
    totalThb,
    savingsThb: standardRateThb * nights - totalThb,
  }
}

/**
 * Authoritative total for a booking — applies the weekly discount when
 * eligible. UI display (StickyBookBar) and server insert (createPendingReservation)
 * MUST both go through this so stored and shown totals match.
 *
 * Returns:
 *   - effectiveRateThb: per-night rate actually charged (300 if weekly, else standard)
 *   - totalThb: total charge for full stay
 *   - weeklyApplied: whether the discount kicked in
 */
export function calculateEffectiveTotal(
  bedCount: number,
  nights: number,
  standardRateThb: number,
): { effectiveRateThb: number; totalThb: number; weeklyApplied: boolean } {
  const weekly = weeklyRateForNights(nights, standardRateThb)
  if (weekly) {
    return {
      effectiveRateThb: weekly.ratePerNight,
      totalThb: weekly.totalThb * bedCount,
      weeklyApplied: true,
    }
  }
  return {
    effectiveRateThb: standardRateThb,
    totalThb: bedCount * nights * standardRateThb,
    weeklyApplied: false,
  }
}

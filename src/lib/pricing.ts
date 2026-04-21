// Pure pricing logic — no database, no side effects.

const HOURS_48 = 48 * 60 * 60 * 1000 // ms

/**
 * Number of nights between checkIn and checkOut (checkout day not counted).
 */
export function calculateNights(checkIn: string, checkOut: string): number {
  const a = new Date(`${checkIn}T00:00:00`)
  const b = new Date(`${checkOut}T00:00:00`)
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
  subtotalThb: number
  depositThb: number
  balanceDueThb: number
} {
  const nights = calculateNights(checkIn, checkOut)
  const subtotalThb = calculateTotal(bedCount, nights, pricePerNightThb)
  const depositThb = calculateDeposit(subtotalThb, depositPercent)

  return {
    nights,
    bedCount,
    pricePerNightThb,
    subtotalThb,
    depositThb,
    balanceDueThb: subtotalThb - depositThb,
  }
}

export type BuildPricingResult = ReturnType<typeof buildPricingBreakdown>

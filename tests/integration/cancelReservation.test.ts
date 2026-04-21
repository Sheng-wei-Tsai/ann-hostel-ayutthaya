// Integration test: cancelReservation server action.
// Tests DB state changes, refund eligibility, and status transitions.
// Stripe is stubbed — no real network calls.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb, seedGuest, seedReservation, getBedIdByLabel, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

// ─── Stub external dependencies ──────────────────────────────────────────────

vi.mock('@/lib/stripe', () => ({
  refundPaymentIntent: vi.fn().mockResolvedValue({ id: 'refund_mock' }),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

// ─── Override getDb to return our test db ─────────────────────────────────────

let db: TestDb

vi.mock('@/lib/db', () => ({
  getDb: () => db,
}))

// Import after mocks are set up
const { cancelReservation } = await import('@/server/actions/cancelReservation')

beforeEach(async () => {
  db = await createTestDb()
})

describe('cancelReservation', () => {
  it('cancels a confirmed reservation and sets status to cancelled', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest = await seedGuest(db, { gender: 'male' })
    // checkIn far in the future — refund eligible
    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-01-01',
      checkOut: '2027-01-03',
      status: 'confirmed',
    })

    const result = await cancelReservation(reservation.code)

    expect(result.ok).toBe(true)
    if (!result.ok) return

    const [updated] = await db
      .select({ status: schema.reservations.status, cancelledAt: schema.reservations.cancelledAt })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, reservation.code))

    expect(updated!.status).toBe('cancelled')
    expect(updated!.cancelledAt).toBeTruthy()
  })

  it('returns ok: false for a non-existent reservation', async () => {
    const result = await cancelReservation('DOES-NOT-EXIST')
    expect(result.ok).toBe(false)
  })

  it('returns ok: false if reservation is already cancelled', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const guest = await seedGuest(db, { gender: 'male' })
    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-02-01',
      checkOut: '2027-02-03',
      status: 'cancelled',
    })

    const result = await cancelReservation(reservation.code)
    expect(result.ok).toBe(false)
  })

  it('issues refund when cancelled > 48h before check-in', async () => {
    const { refundPaymentIntent } = await import('@/lib/stripe')
    vi.mocked(refundPaymentIntent).mockClear()

    const bedId = await getBedIdByLabel(db, 'male-dorm', 'C')
    const guest = await seedGuest(db, { gender: 'male' })
    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-06-01',
      checkOut: '2027-06-03',
      status: 'confirmed',
      stripePaymentIntentId: 'pi_test_123',
    })

    const result = await cancelReservation(reservation.code)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.refunded).toBe(true)
    expect(refundPaymentIntent).toHaveBeenCalledWith('pi_test_123')
  })

  it('does NOT issue refund when cancelled within 48h of check-in', async () => {
    const { refundPaymentIntent } = await import('@/lib/stripe')
    vi.mocked(refundPaymentIntent).mockClear()

    const bedId = await getBedIdByLabel(db, 'male-dorm', 'D')
    const guest = await seedGuest(db, { gender: 'male' })

    // check-in is tomorrow — within 48h
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const dayAfter = new Date(Date.now() + 48 * 60 * 60 * 1000)
    const checkIn = tomorrow.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
    const checkOut = dayAfter.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })

    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn,
      checkOut,
      status: 'confirmed',
      stripePaymentIntentId: 'pi_test_456',
    })

    const result = await cancelReservation(reservation.code)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.refunded).toBe(false)
    expect(refundPaymentIntent).not.toHaveBeenCalled()
  })

  it('preserves reservation_beds rows after cancellation (history)', async () => {
    const bedId = await getBedIdByLabel(db, 'female-dorm', 'A')
    const guest = await seedGuest(db, { gender: 'female' })
    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-03-01',
      checkOut: '2027-03-02',
      status: 'confirmed',
    })

    await cancelReservation(reservation.code)

    const bedRows = await db
      .select()
      .from(schema.reservationBeds)
      .where(eq(schema.reservationBeds.reservationId, reservation.id))

    // Rows are preserved (ON DELETE CASCADE only fires on hard deletes, not status changes)
    expect(bedRows.length).toBeGreaterThan(0)
  })
})

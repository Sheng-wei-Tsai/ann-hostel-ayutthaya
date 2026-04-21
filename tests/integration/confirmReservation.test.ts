// Integration test: confirmReservation server action.
// Called by the Stripe webhook after payment_intent.succeeded.
// Tests idempotency, status transitions, lockbox assignment, and audit log.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eq, isNotNull } from 'drizzle-orm'
import { createTestDb, seedGuest, seedReservation, getBedIdByLabel, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

// ─── Stub external dependencies ──────────────────────────────────────────────

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

// ─── Override getDb to return our test db ─────────────────────────────────────

let db: TestDb

vi.mock('@/lib/db', () => ({
  getDb: () => db,
}))

// Import after mocks are set up
const { confirmReservation } = await import('@/server/actions/confirmReservation')

beforeEach(async () => {
  db = await createTestDb()
})

// ─── Helper: seed a pending reservation with a Stripe PI id ──────────────────

async function seedPendingReservation(piId: string) {
  const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
  const guest = await seedGuest(db, { gender: 'male' })
  const reservation = await seedReservation(db, guest.id, [bedId], {
    checkIn: '2027-09-01',
    checkOut: '2027-09-03',
    status: 'pending',
    stripePaymentIntentId: piId,
  })
  return reservation
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('confirmReservation', () => {
  it('transitions status from pending to confirmed', async () => {
    const piId = 'pi_test_confirm_001'
    const reservation = await seedPendingReservation(piId)

    const result = await confirmReservation(piId)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.reservationCode).toBe(reservation.code)

    const [updated] = await db
      .select({ status: schema.reservations.status, confirmedAt: schema.reservations.confirmedAt })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, reservation.code))

    expect(updated!.status).toBe('confirmed')
    expect(updated!.confirmedAt).toBeTruthy()
  })

  it('clears pendingExpiresAt after confirmation', async () => {
    const piId = 'pi_test_confirm_002'
    // Set a pendingExpiresAt value
    await seedPendingReservation(piId)

    await db
      .update(schema.reservations)
      .set({ pendingExpiresAt: new Date(Date.now() + 10 * 60 * 1000) })
      .where(eq(schema.reservations.stripePaymentIntentId, piId))

    await confirmReservation(piId)

    const [updated] = await db
      .select({ pendingExpiresAt: schema.reservations.pendingExpiresAt })
      .from(schema.reservations)
      .where(eq(schema.reservations.stripePaymentIntentId, piId))

    expect(updated!.pendingExpiresAt).toBeNull()
  })

  it('is idempotent — confirming an already-confirmed reservation returns ok: true', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const guest = await seedGuest(db, { gender: 'male', email: `idem-${Date.now()}@test.com` })
    const piId = 'pi_test_confirm_idem'
    await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-09-10',
      checkOut: '2027-09-12',
      status: 'confirmed',
      stripePaymentIntentId: piId,
    })

    // Call twice — both should succeed without error
    const r1 = await confirmReservation(piId)
    const r2 = await confirmReservation(piId)

    expect(r1.ok).toBe(true)
    expect(r2.ok).toBe(true)
  })

  it('returns ok: false when no reservation found for the PI id', async () => {
    const result = await confirmReservation('pi_does_not_exist')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/not found/i)
  })

  it('returns ok: false for a cancelled reservation', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'C')
    const guest = await seedGuest(db, { gender: 'male', email: `cancelled-${Date.now()}@test.com` })
    const piId = 'pi_test_cancelled'
    await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-09-20',
      checkOut: '2027-09-22',
      status: 'cancelled',
      stripePaymentIntentId: piId,
    })

    const result = await confirmReservation(piId)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/cancelled/i)
  })

  it('assigns a lockbox code from the pool to the reservation', async () => {
    const piId = 'pi_test_lockbox'
    const reservation = await seedPendingReservation(piId)

    // Seed creates lockbox codes (one per bed), so there should be available codes
    const before = await db
      .select({ id: schema.lockboxCodes.id })
      .from(schema.lockboxCodes)
      .where(isNotNull(schema.lockboxCodes.reservationId))

    await confirmReservation(piId)

    const after = await db
      .select({ id: schema.lockboxCodes.id, reservationId: schema.lockboxCodes.reservationId })
      .from(schema.lockboxCodes)
      .where(isNotNull(schema.lockboxCodes.reservationId))

    // One more code should now be assigned
    expect(after.length).toBe(before.length + 1)
    // And it should point to our reservation
    const assigned = after.find((r) => r.reservationId === reservation.id)
    expect(assigned).toBeTruthy()
  })

  it('writes an audit log entry after confirmation', async () => {
    const piId = 'pi_test_audit'
    await seedPendingReservation(piId)

    await confirmReservation(piId)

    const auditRows = await db
      .select({ action: schema.auditLog.action, actor: schema.auditLog.actor })
      .from(schema.auditLog)
      .where(eq(schema.auditLog.action, 'reservation.confirmed'))

    expect(auditRows.length).toBeGreaterThan(0)
    expect(auditRows[0]!.actor).toBe('stripe-webhook')
  })
})

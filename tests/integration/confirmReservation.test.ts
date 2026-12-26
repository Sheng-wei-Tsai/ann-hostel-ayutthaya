// Integration test: confirmReservation server action.
// Called by approveReservation (or admin panel) after owner approves a booking request.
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

// ─── Helper: seed a pending_owner_approval reservation ───────────────────────

async function seedPendingReservation(label: string = 'A') {
  const bedId = await getBedIdByLabel(db, 'male-dorm', label)
  const guest = await seedGuest(db, { gender: 'male' })
  const reservation = await seedReservation(db, guest.id, [bedId], {
    checkIn: '2027-09-01',
    checkOut: '2027-09-03',
    status: 'pending_owner_approval',
  })
  return reservation
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('confirmReservation', () => {
  it('transitions status from pending_owner_approval to confirmed', async () => {
    const reservation = await seedPendingReservation()

    const result = await confirmReservation(reservation.code)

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
    const reservation = await seedPendingReservation()

    await db
      .update(schema.reservations)
      .set({ pendingExpiresAt: new Date(Date.now() + 10 * 60 * 1000) })
      .where(eq(schema.reservations.code, reservation.code))

    await confirmReservation(reservation.code)

    const [updated] = await db
      .select({ pendingExpiresAt: schema.reservations.pendingExpiresAt })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, reservation.code))

    expect(updated!.pendingExpiresAt).toBeNull()
  })

  it('is idempotent — confirming an already-confirmed reservation returns ok: true', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const guest = await seedGuest(db, { gender: 'male', email: `idem-${Date.now()}@test.com` })
    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-09-10',
      checkOut: '2027-09-12',
      status: 'confirmed',
    })

    const r1 = await confirmReservation(reservation.code)
    const r2 = await confirmReservation(reservation.code)

    expect(r1.ok).toBe(true)
    expect(r2.ok).toBe(true)
  })

  it('returns ok: false when no reservation found for the code', async () => {
    const result = await confirmReservation('CODE-DOES-NOT-EXIST')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/not found/i)
  })

  it('returns ok: false for a cancelled reservation', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'C')
    const guest = await seedGuest(db, { gender: 'male', email: `cancelled-${Date.now()}@test.com` })
    const reservation = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-09-20',
      checkOut: '2027-09-22',
      status: 'cancelled',
    })

    const result = await confirmReservation(reservation.code)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/cancelled/i)
  })

  it('assigns a lockbox code from the pool to the reservation', async () => {
    const reservation = await seedPendingReservation()

    const before = await db
      .select({ id: schema.lockboxCodes.id })
      .from(schema.lockboxCodes)
      .where(isNotNull(schema.lockboxCodes.reservationId))

    await confirmReservation(reservation.code)

    const after = await db
      .select({ id: schema.lockboxCodes.id, reservationId: schema.lockboxCodes.reservationId })
      .from(schema.lockboxCodes)
      .where(isNotNull(schema.lockboxCodes.reservationId))

    expect(after.length).toBe(before.length + 1)
    const assigned = after.find((r) => r.reservationId === reservation.id)
    expect(assigned).toBeTruthy()
  })

  it('writes an audit log entry after confirmation', async () => {
    const reservation = await seedPendingReservation()

    await confirmReservation(reservation.code, 'owner')

    const auditRows = await db
      .select({ action: schema.auditLog.action, actor: schema.auditLog.actor })
      .from(schema.auditLog)
      .where(eq(schema.auditLog.action, 'reservation.confirmed'))

    expect(auditRows.length).toBeGreaterThan(0)
    expect(auditRows[0]!.actor).toBe('owner')
  })
})

it('assigns a code only for the selected bed', async () => {
  const r = await seedPendingReservation('B')
  const bed = await getBedIdByLabel(db, 'male-dorm', 'B')
  await confirmReservation(r.code)
  const codes = await db.select().from(schema.lockboxCodes).where(eq(schema.lockboxCodes.reservationId, r.id))
  expect(codes.map(c => c.bedId)).toEqual([bed])
})

it('refuses approval after expiry even before daily housekeeping', async () => {
  const r = await seedPendingReservation()
  await db.update(schema.reservations).set({ pendingExpiresAt: new Date(0) }).where(eq(schema.reservations.id, r.id))
  expect((await confirmReservation(r.code)).ok).toBe(false)
})

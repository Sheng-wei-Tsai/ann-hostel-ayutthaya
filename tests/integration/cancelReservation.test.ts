// Integration test: cancelReservation server action.
// Tests DB state changes and status transitions. No refunds — payment is cash on arrival.

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb, seedGuest, seedReservation, getBedIdByLabel, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

// ─── Stub external dependencies ──────────────────────────────────────────────

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

// Session mocks — default to a guest session for the owning email. Tests that
// need to exercise the unauthenticated or wrong-guest path override per-call.
const mockGetAdminSession = vi.fn<() => Promise<{ email: string } | null>>().mockResolvedValue(null)
const mockGetGuestSession = vi
  .fn<() => Promise<{ accountId: number; email: string } | null>>()
  .mockResolvedValue({ accountId: 1, email: 'owner@test.com' })

vi.mock('@/server/auth', () => ({ getAdminSession: () => mockGetAdminSession() }))
vi.mock('@/server/guest-auth', () => ({ getGuestSession: () => mockGetGuestSession() }))

// ─── Override getDb to return our test db ─────────────────────────────────────

let db: TestDb

vi.mock('@/lib/db', () => ({
  getDb: () => db,
}))

// Import after mocks are set up
const { cancelReservation } = await import('@/server/actions/cancelReservation')

beforeEach(async () => {
  // Keep the 2027 fixtures outside the 48-hour window. Near-term cases use Date.now().
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T12:00:00+07:00') })
  db = await createTestDb()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('cancelReservation', () => {
  // Helper — seed guest + reservation and mock a matching guest session for the
  // ownership check.
  async function seedOwnerAndReservation(
    bedLabel: string,
    dorm: 'male-dorm' | 'female-dorm',
    gender: 'male' | 'female',
    overrides: Parameters<typeof seedReservation>[3] = {},
  ) {
    const bedId = await getBedIdByLabel(db, dorm, bedLabel)
    const guest = await seedGuest(db, { gender })
    const reservation = await seedReservation(db, guest.id, [bedId], overrides)
    mockGetGuestSession.mockResolvedValue({ accountId: guest.id, email: guest.email })
    return { bedId, guest, reservation }
  }

  it('cancels a confirmed reservation and sets status to cancelled', async () => {
    const { reservation } = await seedOwnerAndReservation('A', 'male-dorm', 'male', {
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
    const { reservation } = await seedOwnerAndReservation('B', 'male-dorm', 'male', {
      checkIn: '2027-02-01',
      checkOut: '2027-02-03',
      status: 'cancelled',
    })

    const result = await cancelReservation(reservation.code)
    expect(result.ok).toBe(false)
  })

  it('cancels a pending_owner_approval reservation and returns reservationCode', async () => {
    const { reservation } = await seedOwnerAndReservation('C', 'male-dorm', 'male', {
      checkIn: '2027-06-01',
      checkOut: '2027-06-03',
      status: 'pending_owner_approval',
    })

    const result = await cancelReservation(reservation.code)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.reservationCode).toBe(reservation.code)

    const [updated] = await db
      .select({ status: schema.reservations.status })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, reservation.code))

    expect(updated!.status).toBe('cancelled')
  })

  it('cancels a pending reservation successfully', async () => {
    const { reservation } = await seedOwnerAndReservation('D', 'male-dorm', 'male', {
      checkIn: '2027-07-01',
      checkOut: '2027-07-02',
      status: 'pending',
    })

    const result = await cancelReservation(reservation.code)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.reservationCode).toBe(reservation.code)
  })

  it('blocks non-admin cancellation within 48h of check-in', async () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const checkIn = tomorrow.toISOString().slice(0, 10)
    const checkOut = new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const { reservation } = await seedOwnerAndReservation('B', 'female-dorm', 'female', {
      checkIn,
      checkOut,
      status: 'confirmed',
    })

    const result = await cancelReservation(reservation.code)
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect((result as { tooLate?: boolean }).tooLate).toBe(true)
  })

  it('allows admin session to cancel within 48h of check-in', async () => {
    mockGetAdminSession.mockResolvedValueOnce({ email: 'admin@test.com' })
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000)
    const checkIn = tomorrow.toISOString().slice(0, 10)
    const checkOut = new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const { reservation } = await seedOwnerAndReservation('C', 'female-dorm', 'female', {
      checkIn,
      checkOut,
      status: 'confirmed',
    })

    const result = await cancelReservation(reservation.code)
    expect(result.ok).toBe(true)
  })

  it('rejects cancellation by a different guest (regression for SEC-1 IDOR)', async () => {
    const { reservation } = await seedOwnerAndReservation('A', 'female-dorm', 'female', {
      checkIn: '2027-09-01',
      checkOut: '2027-09-03',
      status: 'confirmed',
    })

    // Override the owner-matching session with a stranger's session for this call.
    mockGetGuestSession.mockResolvedValueOnce({ accountId: 999, email: 'stranger@evil.com' })

    const result = await cancelReservation(reservation.code)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/only cancel your own/i)
  })

  it('rejects cancellation when no session is present (regression for SEC-1 IDOR)', async () => {
    const { reservation } = await seedOwnerAndReservation('B', 'female-dorm', 'female', {
      checkIn: '2027-09-04',
      checkOut: '2027-09-06',
      status: 'confirmed',
    })

    mockGetGuestSession.mockResolvedValueOnce(null)

    const result = await cancelReservation(reservation.code)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/sign in/i)
  })

  it('frees reservation_beds rows after cancellation so the slot can be rebooked', async () => {
    // Regression for C1: status flip alone left UNIQUE(bed_id, night) blocking
    // the slot, permanently retiring it from the bookable pool.
    const { bedId, reservation } = await seedOwnerAndReservation('A', 'female-dorm', 'female', {
      checkIn: '2027-03-01',
      checkOut: '2027-03-02',
      status: 'confirmed',
    })

    await cancelReservation(reservation.code)

    const bedRows = await db
      .select()
      .from(schema.reservationBeds)
      .where(eq(schema.reservationBeds.reservationId, reservation.id))

    expect(bedRows.length).toBe(0)

    // And the slot is reusable: a fresh INSERT on the same (bed_id, night) succeeds.
    const guest2 = await seedGuest(db, { gender: 'female', email: `rebook-${Date.now()}@example.com` })
    await expect(
      seedReservation(db, guest2.id, [bedId], {
        checkIn: '2027-03-01',
        checkOut: '2027-03-02',
        status: 'confirmed',
      })
    ).resolves.toBeTruthy()
  })

  it('persists freed bed allocation in audit_log diff for cancellation history', async () => {
    const { bedId, reservation } = await seedOwnerAndReservation('D', 'female-dorm', 'female', {
      checkIn: '2027-04-01',
      checkOut: '2027-04-02',
      status: 'confirmed',
    })

    await cancelReservation(reservation.code)

    const [entry] = await db
      .select()
      .from(schema.auditLog)
      .where(eq(schema.auditLog.entityId, reservation.id))
      .limit(1)

    expect(entry).toBeTruthy()
    const diff = entry!.diff as { freedBeds?: Array<{ bedId: number; night: string }> }
    expect(diff.freedBeds?.length).toBe(1)
    expect(diff.freedBeds![0]!.bedId).toBe(bedId)
  })
})

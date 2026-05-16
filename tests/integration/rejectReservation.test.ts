// Integration test: rejectReservation server action.
// pending_owner_approval → cancelled; ownerDecisionNote saved; audit log written; email fired.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb, seedGuest, seedReservation, getBedIdByLabel, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

vi.mock('@/lib/email-tasks', () => ({
  sendBookingRejected: vi.fn().mockResolvedValue(undefined),
  sendConfirmationEmail: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

let db: TestDb

vi.mock('@/lib/db', () => ({ getDb: () => db }))

vi.mock('@/server/auth', () => ({
  requireAdminSession: vi.fn().mockResolvedValue({ email: 'admin@test.com' }),
  getAdminSession: vi.fn().mockResolvedValue({ email: 'admin@test.com' }),
}))

const { rejectReservation } = await import('@/server/actions/rejectReservation')

beforeEach(async () => {
  db = await createTestDb()
})

async function seedPending(label = 'A', suffix = '') {
  const bedId = await getBedIdByLabel(db, 'male-dorm', label)
  const guest = await seedGuest(db, { gender: 'male', email: `rej${suffix}-${Date.now()}@test.com` })
  return seedReservation(db, guest.id, [bedId], {
    checkIn: '2027-11-01',
    checkOut: '2027-11-03',
    status: 'pending_owner_approval',
  })
}

describe('rejectReservation', () => {
  it('transitions status to cancelled', async () => {
    const res = await seedPending()

    const result = await rejectReservation({ code: res.code })

    expect(result.ok).toBe(true)

    const [updated] = await db
      .select({ status: schema.reservations.status })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, res.code))

    expect(updated!.status).toBe('cancelled')
  })

  it('saves ownerDecisionNote and ownerDecisionAt', async () => {
    const res = await seedPending('B', '1')

    await rejectReservation({ code: res.code, reason: 'Dates not available.' })

    const [updated] = await db
      .select({
        ownerDecisionNote: schema.reservations.ownerDecisionNote,
        ownerDecisionAt: schema.reservations.ownerDecisionAt,
      })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, res.code))

    expect(updated!.ownerDecisionNote).toBe('Dates not available.')
    expect(updated!.ownerDecisionAt).toBeTruthy()
  })

  it('works without a reason', async () => {
    const res = await seedPending('C', '2')

    const result = await rejectReservation({ code: res.code })

    expect(result.ok).toBe(true)

    const [updated] = await db
      .select({ ownerDecisionNote: schema.reservations.ownerDecisionNote })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, res.code))

    expect(updated!.ownerDecisionNote).toBeNull()
  })

  it('writes an audit log entry with reason', async () => {
    const res = await seedPending('D', '3')

    await rejectReservation({ code: res.code, reason: 'Full house.' })

    const logs = await db
      .select({ action: schema.auditLog.action, diff: schema.auditLog.diff })
      .from(schema.auditLog)
      .where(eq(schema.auditLog.action, 'reservation.rejected'))

    expect(logs.length).toBeGreaterThan(0)
    const entry = logs[0]!
    expect((entry.diff as Record<string, unknown>).reason).toBe('Full house.')
  })

  it('returns ok: false for unknown code', async () => {
    const result = await rejectReservation({ code: 'NO-SUCH-CODE' })
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/not found/i)
  })

  it('returns ok: false when status is not pending_owner_approval', async () => {
    const bedId = await getBedIdByLabel(db, 'female-dorm', 'B')
    const guest = await seedGuest(db, { gender: 'female', email: `fe-${Date.now()}@test.com` })
    const cancelled = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-11-10',
      checkOut: '2027-11-12',
      status: 'cancelled',
    })

    const result = await rejectReservation({ code: cancelled.code })
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/cancelled/i)
  })

  it('fires the rejection email', async () => {
    const { sendBookingRejected } = await import('@/lib/email-tasks')
    vi.clearAllMocks()

    const res = await seedPending()
    await rejectReservation({ code: res.code, reason: 'Sorry, full.' })

    expect(sendBookingRejected).toHaveBeenCalledWith(res.code, 'Sorry, full.')
  })

  it('frees reservation_beds rows so the slot can be rebooked (regression for C1)', async () => {
    const res = await seedPending('B', 'free')
    await rejectReservation({ code: res.code, reason: 'Maintenance day.' })

    const remaining = await db
      .select()
      .from(schema.reservationBeds)
      .where(eq(schema.reservationBeds.reservationId, res.id))

    expect(remaining.length).toBe(0)
  })
})

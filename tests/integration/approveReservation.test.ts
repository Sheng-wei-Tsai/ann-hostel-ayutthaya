// Integration test: approveReservation server action.
// pending_owner_approval → confirmed; lockbox assigned; audit log written; email fired.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eq, isNotNull } from 'drizzle-orm'
import { createTestDb, seedGuest, seedReservation, getBedIdByLabel, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

vi.mock('@/lib/email-tasks', () => ({
  sendConfirmationEmail: vi.fn().mockResolvedValue(undefined),
  sendBookingRejected: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}))

let db: TestDb

vi.mock('@/lib/db', () => ({ getDb: () => db }))

// Admin session stub — approveReservation calls requireAdminSession()
vi.mock('@/server/auth', () => ({
  requireAdminSession: vi.fn().mockResolvedValue({ email: 'admin@test.com' }),
  getAdminSession: vi.fn().mockResolvedValue({ email: 'admin@test.com' }),
}))

const { approveReservation } = await import('@/server/actions/approveReservation')

beforeEach(async () => {
  db = await createTestDb()
})

async function seedPending(label = 'A') {
  const bedId = await getBedIdByLabel(db, 'male-dorm', label)
  const guest = await seedGuest(db, { gender: 'male' })
  return seedReservation(db, guest.id, [bedId], {
    checkIn: '2027-10-01',
    checkOut: '2027-10-03',
    status: 'pending_owner_approval',
  })
}

describe('approveReservation', () => {
  it('transitions status to confirmed', async () => {
    const res = await seedPending()

    const result = await approveReservation({ code: res.code })

    expect(result.ok).toBe(true)

    const [updated] = await db
      .select({ status: schema.reservations.status })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, res.code))

    expect(updated!.status).toBe('confirmed')
  })

  it('sets ownerDecisionAt on approval', async () => {
    const res = await seedPending('B')

    await approveReservation({ code: res.code })

    const [updated] = await db
      .select({ ownerDecisionAt: schema.reservations.ownerDecisionAt })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, res.code))

    expect(updated!.ownerDecisionAt).toBeTruthy()
  })

  it('assigns a lockbox code', async () => {
    const res = await seedPending('C')

    const before = await db
      .select({ id: schema.lockboxCodes.id })
      .from(schema.lockboxCodes)
      .where(isNotNull(schema.lockboxCodes.reservationId))

    await approveReservation({ code: res.code })

    const after = await db
      .select({ reservationId: schema.lockboxCodes.reservationId })
      .from(schema.lockboxCodes)
      .where(isNotNull(schema.lockboxCodes.reservationId))

    expect(after.length).toBe(before.length + 1)
  })

  it('writes an audit log entry', async () => {
    const res = await seedPending('D')

    await approveReservation({ code: res.code })

    const logs = await db
      .select({ action: schema.auditLog.action })
      .from(schema.auditLog)
      .where(eq(schema.auditLog.action, 'reservation.confirmed'))

    expect(logs.length).toBeGreaterThan(0)
  })

  it('returns ok: false for unknown code', async () => {
    const result = await approveReservation({ code: 'NO-SUCH-CODE' })
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/not found/i)
  })

  it('returns ok: false when status is not pending_owner_approval', async () => {
    const bedId = await getBedIdByLabel(db, 'female-dorm', 'A')
    const guest = await seedGuest(db, { gender: 'female', email: `f-${Date.now()}@test.com` })
    const confirmed = await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-10-05',
      checkOut: '2027-10-07',
      status: 'confirmed',
    })

    const result = await approveReservation({ code: confirmed.code })
    expect(result.ok).toBe(false)
    expect(result.error).toMatch(/confirmed/i)
  })

  it('fires the confirmation email', async () => {
    const { sendConfirmationEmail } = await import('@/lib/email-tasks')
    vi.clearAllMocks()

    const res = await seedPending()
    await approveReservation({ code: res.code })

    expect(sendConfirmationEmail).toHaveBeenCalledWith(res.code)
  })
})

// Integration test: a failed guest email is retried as the same email, or not at all.

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import * as schema from '@db/schema'
import { createTestDb, seedGuest, seedReservation, type TestDb } from '../fixtures/db'

const sendEmail = vi.hoisted(() => vi.fn())
const alert = vi.hoisted(() => vi.fn())
vi.mock('@/lib/resend', () => ({ sendEmail }))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert } }))

let db: TestDb
vi.mock('@/lib/db', () => ({ getDb: () => db }))

const tasks = await import('@/lib/email-tasks')

type Row = Partial<typeof schema.reservations.$inferInsert>
const CONFIRMED = /^Booking Confirmed/
const REJECTED = /^Update on Your UNIT 2 Booking Request/
const EXPIRED = /^Booking Request Expired/
const RECEIVED = /^Booking Request Received/

async function seed(overrides: Row) {
  const guest = await seedGuest(db)
  return seedReservation(db, guest.id, [], { ownerEmailStatus: 'sent', ...overrides })
}
const load = async (code: string) =>
  (await db.select().from(schema.reservations).where(eq(schema.reservations.code, code)))[0]!
const subjects = () => sendEmail.mock.calls.map(([mail]) => mail.subject)

beforeEach(async () => {
  db = await createTestDb()
  alert.mockReset()
  sendEmail.mockReset().mockResolvedValue({ ok: true })
})

describe('guest email kind', () => {
  it.each([
    ['request_received', 'pending_owner_approval', tasks.sendBookingRequestReceived],
    ['confirmed', 'confirmed', tasks.sendConfirmationEmail],
    ['rejected', 'cancelled', tasks.sendBookingRejected],
    ['expired', 'cancelled', tasks.sendBookingExpired],
  ] as const)('records %s when the send fails', async (kind, status, send) => {
    const { code } = await seed({ status })
    sendEmail.mockResolvedValue({ ok: false, error: 'down' })
    await send(code)
    expect(await load(code)).toMatchObject({ emailStatus: 'failed', emailKind: kind })
  })
})

describe('retryFailedEmails', () => {
  it.each([
    ['request_received', 'pending_owner_approval', RECEIVED],
    ['confirmed', 'confirmed', CONFIRMED],
    ['rejected', 'cancelled', REJECTED],
    ['expired', 'cancelled', EXPIRED],
  ] as const)('resends the %s email', async (emailKind, status, subject) => {
    const { code } = await seed({ status, emailStatus: 'failed', emailKind })
    expect(await tasks.retryFailedEmails()).toEqual({ retried: 1, succeeded: 1 })
    expect(subjects()).toEqual([expect.stringMatching(subject)])
    expect((await load(code)).emailStatus).toBe('sent')
  })

  it('trusts the recorded kind over the owner decision time', async () => {
    // An expired hold whose decision time was set by an approval that then failed.
    await seed({ status: 'cancelled', emailStatus: 'failed', emailKind: 'expired', ownerDecisionAt: new Date() })
    await tasks.retryFailedEmails()
    expect(subjects()).toEqual([expect.stringMatching(EXPIRED)])
  })

  it('includes the saved reason when resending a rejection', async () => {
    await seed({ status: 'cancelled', emailStatus: 'failed', emailKind: 'rejected', ownerDecisionNote: 'Full' })
    await tasks.retryFailedEmails()
    expect(sendEmail.mock.calls[0]![0].react.props.reason).toBe('Full')
  })

  it.each(['confirmed', 'cancelled', 'pending_owner_approval'] as const)(
    'sends nothing for a %s row from before the kind was recorded', async (status) => {
      const { code } = await seed({ status, emailStatus: 'failed' })
      expect(await tasks.retryFailedEmails()).toEqual({ retried: 0, succeeded: 0 })
      expect(sendEmail).not.toHaveBeenCalled()
      expect((await load(code)).emailStatus).toBe('stuck')
      expect(alert).toHaveBeenCalledWith('EMAIL_RETRY_KIND_UNKNOWN', { code, status })

      await tasks.retryFailedEmails()
      expect(alert).toHaveBeenCalledTimes(1)
    })

  it.each([
    ['request_received', 'cancelled'], // the guest cancelled in the meantime
    ['confirmed', 'cancelled'],
  ] as const)('does not send a %s email once the booking is %s', async (emailKind, status) => {
    const { code } = await seed({ status, emailStatus: 'failed', emailKind })
    await tasks.retryFailedEmails()
    expect(sendEmail).not.toHaveBeenCalled()
    expect((await load(code)).emailStatus).toBe('stuck')
  })

  it('leaves the row failed when the retry also fails', async () => {
    const { code } = await seed({ status: 'confirmed', emailStatus: 'failed', emailKind: 'confirmed' })
    sendEmail.mockResolvedValue({ ok: false, error: 'down' })
    expect(await tasks.retryFailedEmails()).toEqual({ retried: 1, succeeded: 0 })
    expect(await load(code)).toMatchObject({ emailStatus: 'failed', emailKind: 'confirmed' })
  })

  it('still retries the owner email when the guest email kind is unknown', async () => {
    await seed({ status: 'pending_owner_approval', emailStatus: 'failed', ownerEmailStatus: 'failed' })
    expect(await tasks.retryFailedEmails()).toEqual({ retried: 1, succeeded: 1 })
    expect(subjects()).toEqual([expect.stringMatching(/^New Booking Request/)])
  })
})

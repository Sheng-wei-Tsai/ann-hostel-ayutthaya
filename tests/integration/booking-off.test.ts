// With online booking off, or no email sender, nothing is written, issued or promised.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import * as schema from '@db/schema'
import { createTestDb, getBedIdByLabel, type TestDb } from '../fixtures/db'

const mocks = vi.hoisted(() => ({
  getDb: vi.fn(),
  send: vi.fn(),
  requestReceived: vi.fn(),
  ownerRequest: vi.fn(),
  guestToken: vi.fn(async () => 'token'),
  adminToken: vi.fn(async () => 'token'),
  error: vi.fn(),
}))
vi.mock('@/lib/db', () => ({ getDb: mocks.getDb }))
vi.mock('resend', () => ({ Resend: class { emails = { send: mocks.send } } }))
vi.mock('@/lib/email-tasks', () => ({
  sendBookingRequestReceived: mocks.requestReceived,
  sendOwnerApprovalRequest: mocks.ownerRequest,
}))
vi.mock('@/lib/logger', () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: mocks.error, alert: vi.fn() } }))
vi.mock('@/server/guest-auth', () => ({ issueGuestMagicLinkToken: mocks.guestToken }))
vi.mock('@/server/auth', () => ({ issueMagicLinkToken: mocks.adminToken, verifyMagicLinkToken: vi.fn() }))

let db: TestDb
const guest = { fullName: 'Test Guest', email: 'off@example.com', gender: 'male' as const }

beforeEach(async () => {
  vi.clearAllMocks()
  vi.resetModules()
  db = await createTestDb()
  mocks.getDb.mockImplementation(() => db)
  mocks.send.mockResolvedValue({ data: { id: '1' }, error: null })
})
afterEach(() => vi.unstubAllEnvs())

describe('online booking off', () => {
  beforeEach(() => vi.stubEnv('ONLINE_BOOKING_ENABLED', undefined))

  it.each([['en', /WhatsApp or phone/], ['th', /โทรศัพท์/], ['zh', /电话/]] as const)(
    'refuses a valid booking request in %s before touching the database or email', async (locale, message) => {
      const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
      const { createPendingReservation } = await import('@/server/actions/createPendingReservation')
      const result = await createPendingReservation({
        checkIn: '2027-05-01', checkOut: '2027-05-03', bedIds: [bedId], guest, locale,
      })
      expect(result).toEqual({ ok: false, error: expect.stringMatching(message) })
      expect(result).toEqual({ ok: false, error: expect.stringContaining('+66 99 002 2486') })
      expect(mocks.getDb).not.toHaveBeenCalled()
      expect(mocks.requestReceived).not.toHaveBeenCalled()
      expect(mocks.ownerRequest).not.toHaveBeenCalled()
      expect(await db.select().from(schema.reservations)).toHaveLength(0)
      expect(await db.select().from(schema.guests)).toHaveLength(0)
    })

  it.each([undefined, null, 'x', { locale: 'constructor' }])('refuses malformed input %j the same way', async raw => {
    const { createPendingReservation } = await import('@/server/actions/createPendingReservation')
    expect(await createPendingReservation(raw)).toEqual({ ok: false, error: expect.stringMatching(/WhatsApp or phone/) })
  })

  it('refuses a tour booking nobody would be told about', async () => {
    const { bookTour } = await import('@/server/actions/bookTour')
    const result = await bookTour({ tourSlug: 'city-culture', tourDate: '2027-05-01', partySize: 1, guest })
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/WhatsApp or phone/) })
    expect(mocks.getDb).not.toHaveBeenCalled()
  })
})

describe('production without an email sender', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ONLINE_BOOKING_ENABLED', undefined)
    vi.stubEnv('RESEND_FROM', undefined)
  })
  const form = (locale = 'en') => {
    const data = new FormData()
    data.set('email', 'admin@example.com')
    data.set('locale', locale)
    return data
  }

  it('fails and logs instead of using the shared test sender', async () => {
    const { sendEmail } = await import('@/lib/resend')
    const result = await sendEmail({ to: 'a@example.com', subject: 'Hi', react: null as never })
    expect(result).toEqual({ ok: false, error: expect.stringContaining('RESEND_FROM') })
    expect(mocks.send).not.toHaveBeenCalled()
    expect(mocks.error).toHaveBeenCalledWith('email.sender_not_configured', { subject: 'Hi' })
  })

  it.each([['en', /unavailable/], ['th', /ไม่สามารถ/], ['zh', /暂不可用/]] as const)(
    'tells a guest that email sign-in is unavailable in %s', async (locale, message) => {
      const { sendGuestMagicLink } = await import('@/server/actions/sendGuestMagicLink')
      expect(await sendGuestMagicLink(null, form(locale))).toEqual({ ok: false, error: expect.stringMatching(message) })
      expect(mocks.guestToken).not.toHaveBeenCalled()
    })

  it('tells an admin that email sign-in is unavailable', async () => {
    const { sendMagicLink } = await import('@/server/actions/sendMagicLink')
    expect(await sendMagicLink(null, form())).toEqual({ ok: false, error: expect.stringMatching(/unavailable/) })
    const { POST } = await import('@/app/api/admin/auth/route')
    const response = await POST(new NextRequest('http://localhost/api/admin/auth', {
      method: 'POST', body: JSON.stringify({ email: 'admin@example.com' }),
    }))
    expect(response.status).toBe(503)
    expect(mocks.adminToken).not.toHaveBeenCalled()
  })

  it('still sends when a sender is configured while booking is off', async () => {
    vi.stubEnv('RESEND_FROM', 'hotel@example.org')
    const { sendGuestMagicLink } = await import('@/server/actions/sendGuestMagicLink')
    expect(await sendGuestMagicLink(null, form())).toEqual({ ok: true })
    expect(mocks.send).toHaveBeenCalledWith(expect.objectContaining({ from: 'UNIT 2 Hostel <hotel@example.org>' }))
  })
})

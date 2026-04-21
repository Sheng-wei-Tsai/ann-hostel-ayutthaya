// Integration test: Stripe webhook route handler (/api/webhooks/stripe).
// Tests signature verification, event dispatch, idempotency, and error paths.
// No real Stripe network calls — constructStripeEvent is mocked.
// confirmReservation and sendEmail are also mocked to isolate the route logic.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'

// ─── Stub Stripe signature verification ──────────────────────────────────────

const mockConstructStripeEvent = vi.fn()

vi.mock('@/lib/stripe', () => ({
  constructStripeEvent: mockConstructStripeEvent,
}))

// ─── Stub confirmReservation (tested separately) ──────────────────────────────

const mockConfirmReservation = vi.fn()

vi.mock('@/server/actions/confirmReservation', () => ({
  confirmReservation: mockConfirmReservation,
}))

// ─── Stub sendEmail and DB for the email helper inside the route ──────────────

vi.mock('@/lib/resend', () => ({
  sendEmail: vi.fn().mockResolvedValue({ ok: true }),
}))

vi.mock('@/lib/db', () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({
        innerJoin: () => ({
          where: () => ({
            limit: () =>
              Promise.resolve([
                {
                  reservation: {
                    checkIn: '2027-05-01',
                    checkOut: '2027-05-03',
                    totalThb: 700,
                    depositThb: 210,
                    locale: 'en',
                    code: 'TEST-CODE',
                  },
                  guest: { email: 'test@example.com', fullName: 'Test Guest' },
                },
              ]),
          }),
        }),
      }),
    }),
  }),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

// Stub the email template (it has JSX/React dependencies we don't need here)
vi.mock('@/emails/ReservationConfirmed', () => ({
  ReservationConfirmed: () => null,
}))

// ─── Import route handler after mocks ────────────────────────────────────────

const { POST } = await import('@/app/api/webhooks/stripe/route')

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeRequest(body = '{}', signature = 'valid-sig') {
  return new NextRequest('http://localhost/api/webhooks/stripe', {
    method: 'POST',
    headers: { 'stripe-signature': signature },
    body,
  })
}

function makePaymentIntentEvent(piId: string, type = 'payment_intent.succeeded') {
  return {
    type,
    id: `evt_${Date.now()}`,
    data: {
      object: {
        id: piId,
        last_payment_error: null,
      },
    },
  }
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('POST /api/webhooks/stripe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: valid signature
    mockConstructStripeEvent.mockImplementation((_payload, _sig, _secret) =>
      makePaymentIntentEvent('pi_test_001')
    )
    // Default: confirm succeeds
    mockConfirmReservation.mockResolvedValue({ ok: true, reservationCode: 'TEST-CODE' })
  })

  it('returns 400 when stripe-signature header is missing', async () => {
    const req = new NextRequest('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      body: '{}',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns 400 when signature verification fails', async () => {
    mockConstructStripeEvent.mockImplementation(() => {
      throw new Error('No signatures found matching the expected signature')
    })

    const res = await POST(makeRequest('{}', 'bad-sig'))
    expect(res.status).toBe(400)

    const json = await res.json()
    expect(json.error).toMatch(/signature/i)
  })

  it('calls confirmReservation with the PI id on payment_intent.succeeded', async () => {
    mockConstructStripeEvent.mockReturnValue(makePaymentIntentEvent('pi_abc123'))

    await POST(makeRequest())

    expect(mockConfirmReservation).toHaveBeenCalledWith('pi_abc123')
  })

  it('returns 200 ok on successful confirmation', async () => {
    const res = await POST(makeRequest())
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.ok).toBe(true)
  })

  it('returns 500 and does not send email when confirmReservation fails', async () => {
    mockConfirmReservation.mockResolvedValue({ ok: false, error: 'Reservation not found' })
    const { sendEmail } = await import('@/lib/resend')

    const res = await POST(makeRequest())

    expect(res.status).toBe(500)
    expect(sendEmail).not.toHaveBeenCalled()
  })

  it('returns 200 when reservation is already confirmed (idempotent retry)', async () => {
    mockConfirmReservation.mockResolvedValue({ ok: true, reservationCode: 'ALREADY-CODE' })

    const res1 = await POST(makeRequest())
    const res2 = await POST(makeRequest())

    expect(res1.status).toBe(200)
    expect(res2.status).toBe(200)
  })

  it('ignores payment_intent.payment_failed events (returns 200, no confirm call)', async () => {
    mockConstructStripeEvent.mockReturnValue(
      makePaymentIntentEvent('pi_failed_001', 'payment_intent.payment_failed')
    )

    const res = await POST(makeRequest())

    expect(res.status).toBe(200)
    expect(mockConfirmReservation).not.toHaveBeenCalled()
  })

  it('ignores unknown event types and returns 200', async () => {
    mockConstructStripeEvent.mockReturnValue({
      type: 'customer.created',
      id: 'evt_unknown',
      data: { object: {} },
    })

    const res = await POST(makeRequest())

    expect(res.status).toBe(200)
    expect(mockConfirmReservation).not.toHaveBeenCalled()
  })

  it('returns 200 even if email send fails (webhook must not fail on email errors)', async () => {
    const { sendEmail } = await import('@/lib/resend')
    vi.mocked(sendEmail).mockResolvedValueOnce({ ok: false, error: 'Resend API down' })

    const res = await POST(makeRequest())

    // Webhook returns 200 — email failure is logged but not a webhook failure
    expect(res.status).toBe(200)
  })
})

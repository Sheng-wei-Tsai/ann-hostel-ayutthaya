// Stripe webhook handler — Booking Confirmation Agent.
// Verifies signature, dispatches to confirmReservation, sends email.
// Idempotent: replaying the same event is safe.
// AGENT.md §Booking Confirmation Agent

import { NextRequest, NextResponse } from 'next/server'
import { constructStripeEvent } from '@/lib/stripe'
import { confirmReservation } from '@/server/actions/confirmReservation'
import { sendEmail } from '@/lib/resend'
import { getDb } from '@/lib/db'
import { reservations, guests } from '@db/schema'
import { eq } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { createElement } from 'react'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const signature = request.headers.get('stripe-signature')
  if (!signature) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  // Raw body required for signature verification — do not parse as JSON
  const rawBody = await request.text()

  let event
  try {
    event = constructStripeEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    logger.warn('webhook.signature_invalid', { error: String(err) })
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  logger.info('webhook.received', { type: event.type, id: event.id })

  if (event.type === 'payment_intent.succeeded') {
    const pi = event.data.object
    const result = await confirmReservation(pi.id)

    if (!result.ok) {
      if (result.alreadyConfirmed) {
        // Idempotent — already processed
        return NextResponse.json({ ok: true })
      }
      logger.error('webhook.confirm_failed', { piId: pi.id, error: result.error })
      // Return 500 so Stripe retries
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    // Send confirmation email
    const emailResult = await sendConfirmationEmail(result.reservationCode)
    if (!emailResult.ok) {
      // Log but don't fail the webhook — email can be retried separately
      logger.alert('EMAIL_SEND_FAILED', { code: result.reservationCode, error: emailResult.error })
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const pi = event.data.object
    logger.warn('webhook.payment_failed', { piId: pi.id, reason: pi.last_payment_error?.message })
    // Pending reservation will be cleaned up by the housekeeping cron
  }

  return NextResponse.json({ ok: true })
}

async function sendConfirmationEmail(
  reservationCode: string
): Promise<{ ok: boolean; error?: string }> {
  const db = getDb()

  const [row] = await db
    .select({
      reservation: reservations,
      guest: guests,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, reservationCode))
    .limit(1)

  if (!row) {
    return { ok: false, error: 'Reservation not found for email send' }
  }

  // Lazy-import the email template to avoid bundling React Email in the webhook handler at module load
  const { ReservationConfirmed } = await import('@/emails/ReservationConfirmed')

  const subject =
    row.reservation.locale === 'th'
      ? `ยืนยันการจอง UNIT 2 — ${reservationCode}`
      : row.reservation.locale === 'zh'
        ? `UNIT 2 预订确认 — ${reservationCode}`
        : `Booking Confirmed — UNIT 2 Hostel (${reservationCode})`

  return sendEmail({
    to: row.guest.email,
    subject,
    react: createElement(ReservationConfirmed, {
      reservationCode,
      guestName: row.guest.fullName,
      checkIn: row.reservation.checkIn,
      checkOut: row.reservation.checkOut,
      totalThb: row.reservation.totalThb,
      depositThb: row.reservation.depositThb,
      locale: row.reservation.locale,
    }),
  })
}

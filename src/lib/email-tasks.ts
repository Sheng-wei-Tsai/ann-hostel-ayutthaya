// Shared email send functions used by server actions and cron.
// Never import from client components.

import { createElement } from 'react'
import { eq, or } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, guests, type EmailKind, type Reservation } from '@db/schema'
import { sendEmail } from '@/lib/resend'
import { signApprovalToken } from '@/lib/owner-approval-token'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function loadRow(reservationCode: string) {
  const db = getDb()
  const [row] = await db
    .select({ reservation: reservations, guest: guests })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, reservationCode))
    .limit(1)
  return row ?? null
}

async function updateEmailStatus(reservationCode: string, emailKind: EmailKind, ok: boolean) {
  const db = getDb()
  await db
    .update(reservations)
    .set({ emailStatus: ok ? 'sent' : 'failed', emailKind, updatedAt: new Date() })
    .where(eq(reservations.code, reservationCode))
}

async function updateOwnerEmailStatus(reservationCode: string, ok: boolean) {
  const db = getDb()
  await db
    .update(reservations)
    .set({ ownerEmailStatus: ok ? 'sent' : 'failed', updatedAt: new Date() })
    .where(eq(reservations.code, reservationCode))
}

// ─── Guest-facing emails ───────────────────────────────────────────────────────

export async function sendBookingRequestReceived(
  reservationCode: string
): Promise<{ ok: boolean; error?: string }> {
  const row = await loadRow(reservationCode)
  if (!row) return { ok: false, error: 'Reservation not found' }

  const { BookingRequestReceived } = await import('@/emails/BookingRequestReceived')
  const locale = row.reservation.locale

  const subject =
    locale === 'th'
      ? `UNIT 2 ได้รับคำขอจองของคุณแล้ว — ${reservationCode}`
      : locale === 'zh'
        ? `UNIT 2 已收到您的预订申请 — ${reservationCode}`
        : `Booking Request Received — UNIT 2 Hostel (${reservationCode})`

  const result = await sendEmail({
    to: row.guest.email,
    subject,
    react: createElement(BookingRequestReceived, {
      reservationCode,
      guestName: row.guest.fullName,
      checkIn: row.reservation.checkIn,
      checkOut: row.reservation.checkOut,
      totalThb: row.reservation.totalThb,
      locale,
    }),
  })
  await updateEmailStatus(reservationCode, 'request_received', result.ok)
  return result
}

export async function sendConfirmationEmail(
  reservationCode: string
): Promise<{ ok: boolean; error?: string }> {
  const row = await loadRow(reservationCode)
  if (!row) return { ok: false, error: 'Reservation not found' }

  const { ReservationConfirmed } = await import('@/emails/ReservationConfirmed')
  const locale = row.reservation.locale

  const subject =
    locale === 'th'
      ? `ยืนยันการจอง UNIT 2 — ${reservationCode}`
      : locale === 'zh'
        ? `UNIT 2 预订确认 — ${reservationCode}`
        : `Booking Confirmed — UNIT 2 Hostel (${reservationCode})`

  const result = await sendEmail({
    to: row.guest.email,
    subject,
    react: createElement(ReservationConfirmed, {
      reservationCode,
      guestName: row.guest.fullName,
      checkIn: row.reservation.checkIn,
      checkOut: row.reservation.checkOut,
      totalThb: row.reservation.totalThb,
      locale,
    }),
  })
  await updateEmailStatus(reservationCode, 'confirmed', result.ok)
  return result
}

export async function sendBookingRejected(
  reservationCode: string,
  reason?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const row = await loadRow(reservationCode)
  if (!row) return { ok: false, error: 'Reservation not found' }

  const { BookingRejected } = await import('@/emails/BookingRejected')
  const locale = row.reservation.locale

  const subject =
    locale === 'th'
      ? `อัปเดตคำขอจองที่ UNIT 2 — ${reservationCode}`
      : locale === 'zh'
        ? `UNIT 2 预订申请更新 — ${reservationCode}`
        : `Update on Your UNIT 2 Booking Request (${reservationCode})`

  const result = await sendEmail({
    to: row.guest.email,
    subject,
    react: createElement(BookingRejected, {
      reservationCode,
      guestName: row.guest.fullName,
      checkIn: row.reservation.checkIn,
      checkOut: row.reservation.checkOut,
      reason,
      locale,
    }),
  })
  await updateEmailStatus(reservationCode, 'rejected', result.ok)
  return result
}

export async function sendBookingExpired(
  reservationCode: string
): Promise<{ ok: boolean; error?: string }> {
  const row = await loadRow(reservationCode)
  if (!row) return { ok: false, error: 'Reservation not found' }

  const { BookingExpired } = await import('@/emails/BookingExpired')
  const locale = row.reservation.locale

  const subject =
    locale === 'th'
      ? `คำขอจองที่ UNIT 2 หมดอายุ — ${reservationCode}`
      : locale === 'zh'
        ? `UNIT 2 预订申请已过期 — ${reservationCode}`
        : `Booking Request Expired — UNIT 2 Hostel (${reservationCode})`

  const result = await sendEmail({
    to: row.guest.email,
    subject,
    react: createElement(BookingExpired, {
      reservationCode,
      guestName: row.guest.fullName,
      checkIn: row.reservation.checkIn,
      checkOut: row.reservation.checkOut,
      locale,
    }),
  })
  await updateEmailStatus(reservationCode, 'expired', result.ok)
  return result
}

// ─── Owner notification ────────────────────────────────────────────────────────

export async function sendOwnerApprovalRequest(
  reservationCode: string
): Promise<{ ok: boolean; error?: string }> {
  const row = await loadRow(reservationCode)
  if (!row) return { ok: false, error: 'Reservation not found' }

  const baseUrl = env.NEXT_PUBLIC_URL
  const ownerWhatsapp = env.OWNER_WHATSAPP_NUMBER

  const [approveToken, rejectToken] = await Promise.all([
    signApprovalToken(reservationCode, 'approve'),
    signApprovalToken(reservationCode, 'reject'),
  ])

  const approveUrl = `${baseUrl}/api/owner-approval/${encodeURIComponent(approveToken)}`
  const rejectUrl  = `${baseUrl}/api/owner-approval/${encodeURIComponent(rejectToken)}`

  const waText = encodeURIComponent(
    `Hi! I'm confirming your booking at UNIT 2 Hostel (code ${reservationCode}). Check-in ${row.reservation.checkIn}, check-out ${row.reservation.checkOut}. Total ${row.reservation.totalThb} THB cash on arrival. Please reply to confirm or let me know if you have questions.`
  )
  const whatsappUrl = `https://wa.me/${ownerWhatsapp.replace(/[^0-9]/g, '')}?text=${waText}`

  const { OwnerApprovalRequest } = await import('@/emails/OwnerApprovalRequest')

  const result = await sendEmail({
    to: env.ADMIN_EMAIL,
    subject: `New Booking Request: ${row.guest.fullName} (${reservationCode}) — ${row.reservation.checkIn}`,
    react: createElement(OwnerApprovalRequest, {
      reservationCode,
      guestName: row.guest.fullName,
      guestEmail: row.guest.email,
      guestPhone: row.guest.phone,
      checkIn: row.reservation.checkIn,
      checkOut: row.reservation.checkOut,
      totalThb: row.reservation.totalThb,
      approveUrl,
      rejectUrl,
      whatsappUrl,
    }),
  })
  await updateOwnerEmailStatus(reservationCode, result.ok)
  if (!result.ok) {
    logger.alert('OWNER_APPROVAL_EMAIL_FAILED', { code: reservationCode, error: result.error })
  }
  return result
}

// The booking status in which each guest email is still true.
const EMAIL_KIND_STATUS: Record<EmailKind, Reservation['status']> = {
  request_received: 'pending_owner_approval',
  confirmed: 'confirmed',
  rejected: 'cancelled',
  expired: 'cancelled',
}

function resendGuestEmail(kind: EmailKind, code: string, rejectionReason: string | null) {
  switch (kind) {
    case 'request_received': return sendBookingRequestReceived(code)
    case 'confirmed': return sendConfirmationEmail(code)
    case 'rejected': return sendBookingRejected(code, rejectionReason)
    case 'expired': return sendBookingExpired(code)
  }
}

/** Take a guest email out of automatic retry. */
async function markEmailStuck(reservationCode: string) {
  await getDb()
    .update(reservations)
    .set({ emailStatus: 'stuck', updatedAt: new Date() })
    .where(eq(reservations.code, reservationCode))
}

/** Retry all reservations where the guest or owner email failed. Called by housekeeping cron. */
export async function retryFailedEmails(): Promise<{ retried: number; succeeded: number }> {
  const db = getDb()

  const failed = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      emailStatus: reservations.emailStatus,
      emailKind: reservations.emailKind,
      ownerEmailStatus: reservations.ownerEmailStatus,
      ownerDecisionNote: reservations.ownerDecisionNote,
    })
    .from(reservations)
    .where(
      or(
        eq(reservations.emailStatus, 'failed'),
        eq(reservations.ownerEmailStatus, 'failed')
      )
    )

  const retried = new Set<string>()
  let succeeded = 0

  for (const r of failed) {
    // Retry owner approval email if needed
    if (r.ownerEmailStatus === 'failed' && r.status === 'pending_owner_approval') {
      retried.add(r.code)
      const result = await sendOwnerApprovalRequest(r.code)
      if (result.ok) {
        succeeded++
        logger.info('email_retry.owner_success', { code: r.code })
      } else {
        logger.alert('OWNER_EMAIL_RETRY_FAILED', { code: r.code, error: result.error })
      }
    }

    // Retry guest-facing email if needed
    if (r.emailStatus === 'failed') {
      // Rows from before the kind was recorded: status alone cannot tell a
      // rejection from an expiry or a guest's own cancellation, so do not guess.
      if (!r.emailKind) {
        await markEmailStuck(r.code)
        logger.alert('EMAIL_RETRY_KIND_UNKNOWN', { code: r.code, status: r.status })
        continue
      }
      // The booking has moved on, so the failed email is no longer true.
      if (EMAIL_KIND_STATUS[r.emailKind] !== r.status) {
        await markEmailStuck(r.code)
        logger.warn('email_retry.obsolete', { code: r.code, kind: r.emailKind, status: r.status })
        continue
      }

      retried.add(r.code)
      const result = await resendGuestEmail(r.emailKind, r.code, r.ownerDecisionNote)

      if (result.ok) {
        succeeded++
        logger.info('email_retry.success', { code: r.code, status: r.status })
      } else {
        logger.alert('EMAIL_RETRY_FAILED', { code: r.code, status: r.status, error: result.error })
      }
    }
  }

  return { retried: retried.size, succeeded }
}

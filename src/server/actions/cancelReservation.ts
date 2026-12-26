'use server'

import { hostel } from '@/lib/hostel'
// Cancels a reservation. No refund logic — payment was cash on arrival.
// Guest-initiated cancellations are blocked within 48h of check-in.
// IMPORTANT: status flip alone does NOT free the bed×night slots — the
// UNIQUE(bed_id, night) constraint still holds them. The transaction also
// DELETEs the reservation_beds rows so the slots return to the available pool.
// The bed allocation is captured in the audit_log diff payload for history.

import { eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, reservationBeds, guests, auditLog } from '@db/schema'
import { logger } from '@/lib/logger'
import { getAdminSession } from '@/server/auth'
import { getGuestSession } from '@/server/guest-auth'

export type CancelReservationResult =
  | { ok: true; reservationCode: string }
  | { ok: false; error: string; tooLate?: boolean }

export async function cancelReservation(
  reservationCode: string,
): Promise<CancelReservationResult> {
  const [adminSession, guestSession] = await Promise.all([
    getAdminSession().catch(() => null),
    getGuestSession().catch(() => null),
  ])

  const isAdmin = !!adminSession
  const actor = adminSession
    ? `admin:${adminSession.email}`
    : guestSession
    ? `guest:${guestSession.email}`
    : 'system'

  const db = getDb()

  const [reservation] = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      checkIn: reservations.checkIn,
      guestEmail: guests.email,
    })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, reservationCode))
    .limit(1)

  if (!reservation) {
    return { ok: false, error: 'Reservation not found' }
  }

  // Authorization: admins bypass, guest sessions must own the reservation.
  // Unauthenticated callers are rejected outright — a leaked confirmation code
  // alone should not let a third party cancel someone else's booking.
  if (!isAdmin) {
    if (!guestSession) {
      logger.warn('cancel.denied_unauthenticated', { code: reservationCode })
      return { ok: false, error: 'Sign in to cancel this reservation.' }
    }
    if (guestSession.email.toLowerCase() !== reservation.guestEmail.toLowerCase()) {
      logger.warn('cancel.denied_owner_mismatch', { code: reservationCode, attemptedBy: guestSession.email })
      return { ok: false, error: 'You can only cancel your own reservations.' }
    }
  }

  if (!['pending', 'pending_owner_approval', 'confirmed'].includes(reservation.status)) {
    return { ok: false, error: `Cannot cancel a reservation with status: ${reservation.status}` }
  }

  // Enforce 48h rule unless the caller is an authenticated admin
  if (!isAdmin) {
    const checkInMs = new Date(`${reservation.checkIn}T${hostel.checkIn}:00+07:00`).getTime()
    const hoursUntilCheckIn = (checkInMs - Date.now()) / 3_600_000
    if (hoursUntilCheckIn < 48) {
      return {
        ok: false,
        error: 'Cancellations are not allowed within 48 hours of check-in.',
        tooLate: true,
      }
    }
  }

  try {
    await db.transaction(async (tx) => {
      // Snapshot bed allocation before deletion so audit log retains history.
      const freedBeds = await tx
        .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
        .from(reservationBeds)
        .where(eq(reservationBeds.reservationId, reservation.id))

      await tx
        .update(reservations)
        .set({ status: 'cancelled', cancelledAt: new Date(), updatedAt: new Date() })
        .where(eq(reservations.id, reservation.id))

      // Free the bed×night slots — UNIQUE(bed_id, night) otherwise blocks future bookings.
      await tx
        .delete(reservationBeds)
        .where(eq(reservationBeds.reservationId, reservation.id))

      await tx.insert(auditLog).values({
        actor,
        action: 'reservation.cancelled',
        entity: 'reservations',
        entityId: reservation.id,
        diff: { from: reservation.status, to: 'cancelled', freedBeds },
      })
    })

    logger.info('cancel.success', { code: reservationCode, actor })
    return { ok: true, reservationCode }
  } catch (err) {
    logger.error('cancel.failed', { code: reservationCode, error: String(err) })
    return { ok: false, error: 'Cancellation failed. Please try again or contact us.' }
  }
}

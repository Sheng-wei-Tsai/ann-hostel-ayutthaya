'use server'

// Cancels a reservation.
// ≥ 48h before check-in → automatic Stripe refund.
// < 48h before check-in → cancellation recorded, refund blocked (manual admin step).
// CLAUDE.md §The Contract — cancellation window

import { eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, auditLog } from '@db/schema'
import { calculateCancellationPolicy } from '@/lib/pricing'
import { refundPaymentIntent } from '@/lib/stripe'
import { logger } from '@/lib/logger'

export type CancelReservationResult =
  | { ok: true; refunded: boolean; reservationCode: string }
  | { ok: false; error: string }

export async function cancelReservation(
  reservationCode: string,
  actor: string = 'guest'
): Promise<CancelReservationResult> {
  const db = getDb()

  const [reservation] = await db
    .select()
    .from(reservations)
    .where(eq(reservations.code, reservationCode))
    .limit(1)

  if (!reservation) {
    return { ok: false, error: 'Reservation not found' }
  }

  if (!['pending', 'confirmed'].includes(reservation.status)) {
    return { ok: false, error: `Cannot cancel a reservation with status: ${reservation.status}` }
  }

  const checkInDate = new Date(`${reservation.checkIn}T00:00:00+07:00`)
  const policy = calculateCancellationPolicy(checkInDate, new Date())
  let refunded = false

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(reservations)
        .set({ status: 'cancelled', cancelledAt: new Date(), updatedAt: new Date() })
        .where(eq(reservations.id, reservation.id))

      await tx.insert(auditLog).values({
        actor,
        action: 'reservation.cancelled',
        entity: 'reservations',
        entityId: reservation.id,
        diff: {
          from: reservation.status,
          to: 'cancelled',
          refundEligible: policy.eligible,
        },
      })
    })

    // Issue refund outside transaction — can be retried independently
    if (policy.eligible && reservation.stripePaymentIntentId) {
      const refund = await refundPaymentIntent(reservation.stripePaymentIntentId)
      refunded = refund !== null
      if (refunded) {
        logger.info('cancel.refunded', { code: reservationCode, piId: reservation.stripePaymentIntentId })
      }
    } else if (!policy.eligible) {
      logger.warn('cancel.no_refund_window', { code: reservationCode, checkIn: reservation.checkIn })
    }

    return { ok: true, refunded, reservationCode }
  } catch (err) {
    logger.error('cancel.failed', { code: reservationCode, error: String(err) })
    return { ok: false, error: 'Cancellation failed. Please try again or contact us.' }
  }
}

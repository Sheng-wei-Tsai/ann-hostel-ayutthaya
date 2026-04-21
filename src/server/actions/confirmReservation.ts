'use server'

// Called by the Stripe webhook handler after payment_intent.succeeded.
// Idempotent on stripePaymentIntentId — safe to retry.
// AGENT.md §Booking Confirmation Agent

import { eq, isNull } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, lockboxCodes, auditLog } from '@db/schema'
import { logger } from '@/lib/logger'

export type ConfirmReservationResult =
  | { ok: true; reservationCode: string }
  | { ok: false; error: string; alreadyConfirmed?: boolean }

export async function confirmReservation(
  stripePaymentIntentId: string
): Promise<ConfirmReservationResult> {
  const db = getDb()

  // 1. Find reservation by PI id
  const [reservation] = await db
    .select()
    .from(reservations)
    .where(eq(reservations.stripePaymentIntentId, stripePaymentIntentId))
    .limit(1)

  if (!reservation) {
    logger.error('confirm.reservation_not_found', { piId: stripePaymentIntentId })
    return { ok: false, error: 'Reservation not found for this payment' }
  }

  // 2. Idempotency guard — already confirmed is not an error
  if (reservation.status === 'confirmed') {
    logger.info('confirm.already_confirmed', { code: reservation.code })
    return { ok: true, reservationCode: reservation.code }
  }

  if (['cancelled', 'noshow'].includes(reservation.status)) {
    logger.warn('confirm.invalid_status', { code: reservation.code, status: reservation.status })
    return { ok: false, error: `Reservation is ${reservation.status} — cannot confirm` }
  }

  // 3. Assign a lockbox code from the pool for each bed in the reservation
  // (Lock code assignment is best-effort; missing codes page the admin)
  try {
    await db.transaction(async (tx) => {
      // Mark reservation confirmed
      await tx
        .update(reservations)
        .set({
          status: 'confirmed',
          confirmedAt: new Date(),
          updatedAt: new Date(),
          pendingExpiresAt: null,
        })
        .where(eq(reservations.id, reservation.id))

      // Assign available lockbox codes to this reservation
      // We don't strictly need them at confirmation time — they're revealed T-24h.
      // But we pre-assign now so we can detect shortages early.
      const available = await tx
        .select({ id: lockboxCodes.id })
        .from(lockboxCodes)
        .where(isNull(lockboxCodes.reservationId))
        .limit(1)  // One code per reservation (guests share if multiple beds)

      if (available[0]) {
        await tx
          .update(lockboxCodes)
          .set({ reservationId: reservation.id, assignedAt: new Date() })
          .where(eq(lockboxCodes.id, available[0].id))
      } else {
        // No codes available — alert the admin, but don't fail the confirmation
        logger.alert('LOCKBOX_CODES_EXHAUSTED', { reservationId: reservation.id, code: reservation.code })
      }

      // Audit trail
      await tx.insert(auditLog).values({
        actor: 'stripe-webhook',
        action: 'reservation.confirmed',
        entity: 'reservations',
        entityId: reservation.id,
        diff: { from: reservation.status, to: 'confirmed', piId: stripePaymentIntentId },
      })
    })

    logger.info('confirm.success', { code: reservation.code })
    return { ok: true, reservationCode: reservation.code }
  } catch (err) {
    logger.error('confirm.transaction_failed', { code: reservation.code, error: String(err) })
    return { ok: false, error: 'Confirmation transaction failed' }
  }
}

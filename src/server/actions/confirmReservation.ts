'use server'

// Confirms a reservation after owner approval.
// Idempotent on reservationCode — safe to retry.
// FOR UPDATE on reservation row prevents concurrent double-confirm.
// FOR UPDATE SKIP LOCKED on lockbox prevents double-assignment.

import { eq, isNull, and } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, lockboxCodes, auditLog } from '@db/schema'
import { logger } from '@/lib/logger'

export type ConfirmReservationResult =
  | { ok: true; reservationCode: string }
  | { ok: false; error: string; alreadyConfirmed?: boolean }

export async function confirmReservation(
  reservationCode: string,
  actor: string = 'system'
): Promise<ConfirmReservationResult> {
  const db = getDb()

  try {
    let alreadyConfirmed = false

    await db.transaction(async (tx) => {
      // Lock the row for this transaction — prevents concurrent confirms from racing
      const [reservation] = await tx
        .select({ id: reservations.id, status: reservations.status })
        .from(reservations)
        .where(eq(reservations.code, reservationCode))
        .for('update')
        .limit(1)

      if (!reservation) throw new Error('RESERVATION_NOT_FOUND')

      if (reservation.status === 'confirmed') {
        alreadyConfirmed = true
        return
      }

      if (!['pending', 'pending_owner_approval'].includes(reservation.status)) {
        throw new Error(`INVALID_STATUS:${reservation.status}`)
      }

      await tx
        .update(reservations)
        .set({
          status: 'confirmed',
          confirmedAt: new Date(),
          updatedAt: new Date(),
          pendingExpiresAt: null,
        })
        .where(eq(reservations.id, reservation.id))

      // FOR UPDATE + IS NULL guard in the UPDATE prevents double-assignment under concurrency.
      // If another transaction claims the lockbox between our SELECT and UPDATE, the UPDATE
      // affects 0 rows and we fall through to the EXHAUSTED alert.
      const [available] = await tx
        .select({ id: lockboxCodes.id })
        .from(lockboxCodes)
        .where(isNull(lockboxCodes.reservationId))
        .for('update')
        .limit(1)

      if (available) {
        const assigned = await tx
          .update(lockboxCodes)
          .set({ reservationId: reservation.id, assignedAt: new Date() })
          .where(and(eq(lockboxCodes.id, available.id), isNull(lockboxCodes.reservationId)))
          .returning({ id: lockboxCodes.id })
        if (!assigned[0]) {
          logger.alert('LOCKBOX_CODES_EXHAUSTED', { reservationId: reservation.id, code: reservationCode })
        }
      } else {
        logger.alert('LOCKBOX_CODES_EXHAUSTED', { reservationId: reservation.id, code: reservationCode })
      }

      await tx.insert(auditLog).values({
        actor,
        action: 'reservation.confirmed',
        entity: 'reservations',
        entityId: reservation.id,
        diff: { from: reservation.status, to: 'confirmed' },
      })
    })

    if (alreadyConfirmed) {
      logger.info('confirm.already_confirmed', { code: reservationCode })
      return { ok: true, reservationCode }
    }

    logger.info('confirm.success', { code: reservationCode })
    return { ok: true, reservationCode }
  } catch (err) {
    const message = String(err)
    if (message === 'Error: RESERVATION_NOT_FOUND') {
      logger.error('confirm.reservation_not_found', { code: reservationCode })
      return { ok: false, error: 'Reservation not found' }
    }
    if (message.startsWith('Error: INVALID_STATUS:')) {
      const status = message.split(':')[2] ?? 'unknown'
      logger.warn('confirm.invalid_status', { code: reservationCode, status })
      return { ok: false, error: `Reservation is ${status} — cannot confirm` }
    }
    logger.error('confirm.transaction_failed', { code: reservationCode, error: message })
    return { ok: false, error: 'Confirmation transaction failed' }
  }
}

import { and, eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { reservations, reservationBeds, auditLog } from '@db/schema'
import { sendBookingRejected } from '@/lib/email-tasks'

// Internal only. Both callers authenticate before invoking this transaction.
export async function rejectPendingReservation(code: string, actor: string, reason?: string) {
  const db = getDb()

  const [reservation] = await db
    .select({ id: reservations.id, status: reservations.status })
    .from(reservations)
    .where(eq(reservations.code, code))
    .limit(1)

  if (!reservation) return { ok: false, error: 'Reservation not found.' }

  if (reservation.status !== 'pending_owner_approval') {
    return { ok: false, error: `Cannot reject a reservation with status: ${reservation.status}` }
  }

  const now = new Date()

  const rejected = await db.transaction(async (tx) => {
    // Snapshot bed allocation before deletion so audit log retains history.
    const freedBeds = await tx
      .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
      .from(reservationBeds)
      .where(eq(reservationBeds.reservationId, reservation.id))

    const changed = await tx
      .update(reservations)
      .set({
        status: 'cancelled',
        cancelledAt: now,
        ownerDecisionAt: now,
        ownerDecisionNote: reason ?? null,
        updatedAt: now,
      })
      .where(and(eq(reservations.id, reservation.id), eq(reservations.status, 'pending_owner_approval')))
      .returning({ id: reservations.id })
    if (!changed.length) return false

    // Free bed×night slots — UNIQUE(bed_id, night) otherwise blocks future bookings.
    await tx
      .delete(reservationBeds)
      .where(eq(reservationBeds.reservationId, reservation.id))

    await tx.insert(auditLog).values({
      actor,
      action: 'reservation.rejected',
      entity: 'reservations',
      entityId: reservation.id,
      diff: { from: 'pending_owner_approval', to: 'cancelled', reason, freedBeds },
    })
    return true
  })
  if (!rejected) return { ok: false, error: 'Already handled' }

  await sendBookingRejected(code, reason)

  return { ok: true }
}

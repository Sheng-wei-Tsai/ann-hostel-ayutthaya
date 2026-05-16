'use server'

import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { reservations, reservationBeds, auditLog } from '@db/schema'
import { sendBookingRejected } from '@/lib/email-tasks'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  code: z.string().min(1),
  reason: z.string().max(500).optional(),
})

export async function rejectReservation(
  input: z.infer<typeof schema>
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession()

  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid input.' }

  const { code, reason } = parsed.data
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

  await db.transaction(async (tx) => {
    // Snapshot bed allocation before deletion so audit log retains history.
    const freedBeds = await tx
      .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
      .from(reservationBeds)
      .where(eq(reservationBeds.reservationId, reservation.id))

    await tx
      .update(reservations)
      .set({
        status: 'cancelled',
        cancelledAt: now,
        ownerDecisionAt: now,
        ownerDecisionNote: reason ?? null,
        updatedAt: now,
      })
      .where(eq(reservations.id, reservation.id))

    // Free bed×night slots — UNIQUE(bed_id, night) otherwise blocks future bookings.
    await tx
      .delete(reservationBeds)
      .where(eq(reservationBeds.reservationId, reservation.id))

    await tx.insert(auditLog).values({
      actor: `admin:${session.email}`,
      action: 'reservation.rejected',
      entity: 'reservations',
      entityId: reservation.id,
      diff: { from: 'pending_owner_approval', to: 'cancelled', reason, freedBeds },
    })
  })

  await sendBookingRejected(code, reason)

  logger.info('admin.reservation.rejected', { code, by: session.email })

  revalidatePath(`/admin/reservations/${code}`)
  revalidatePath('/admin/reservations')
  revalidatePath('/admin')

  return { ok: true }
}

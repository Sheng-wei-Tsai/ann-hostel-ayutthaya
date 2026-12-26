'use server'

import { cancelReservation } from './cancelReservation'
import { approveReservation } from './approveReservation'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { reservations, auditLog } from '@db/schema'
import { eq } from 'drizzle-orm'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  code: z.string().min(1),
  status: z.enum(['checkedin', 'checkedout', 'noshow', 'cancelled', 'confirmed']),
})

// Allowed manual admin transitions — prevents nonsensical state jumps
const VALID_TRANSITIONS: Record<string, string[]> = {
  confirmed:               ['checkedin', 'noshow', 'cancelled'],
  checkedin:               ['checkedout', 'noshow'],
  pending:                 ['cancelled'],
  pending_owner_approval:  ['confirmed', 'cancelled'],
}

export async function updateReservationStatus(
  input: z.infer<typeof schema>,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession()

  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Invalid input.' }
  }

  const { code, status } = parsed.data

  const db = getDb()

  const [reservation] = await db
    .select({ id: reservations.id, status: reservations.status })
    .from(reservations)
    .where(eq(reservations.code, code))
    .limit(1)

  if (!reservation) {
    return { ok: false, error: 'Reservation not found.' }
  }

  const allowed = VALID_TRANSITIONS[reservation.status] ?? []
  if (!allowed.includes(status)) {
    return {
      ok: false,
      error: `Cannot move ${reservation.status} → ${status}. Allowed: ${allowed.join(', ') || 'none'}.`,
    }
  }

  const now = new Date()
  const extra: Record<string, unknown> = {}
  if (status === 'checkedin') extra.checkedInAt = now
  if (status === 'checkedout') extra.checkedOutAt = now
  if (status === 'cancelled') return cancelReservation(code)
  if (status === 'confirmed') return approveReservation({ code })

  await db.transaction(async (tx) => {
    await tx
      .update(reservations)
      .set({ status, updatedAt: now, ...extra })
      .where(eq(reservations.id, reservation.id))

    await tx.insert(auditLog).values({
      actor: `admin:${session.email}`,
      action: 'reservation.status_changed',
      entity: 'reservations',
      entityId: reservation.id,
      diff: { from: reservation.status, to: status },
    })
  })

  logger.info('admin.reservation.status', { code, from: reservation.status, to: status, by: session.email })

  revalidatePath(`/admin/reservations/${code}`)
  revalidatePath('/admin/reservations')
  revalidatePath('/admin')

  return { ok: true }
}

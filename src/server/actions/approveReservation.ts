'use server'

import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { reservations } from '@db/schema'
import { confirmReservation } from './confirmReservation'
import { sendConfirmationEmail } from '@/lib/email-tasks'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({ code: z.string().min(1) })

export async function approveReservation(
  input: z.infer<typeof schema>
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession()

  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Invalid input.' }

  const { code } = parsed.data
  const db = getDb()

  const [reservation] = await db
    .select({ id: reservations.id, status: reservations.status })
    .from(reservations)
    .where(eq(reservations.code, code))
    .limit(1)

  if (!reservation) return { ok: false, error: 'Reservation not found.' }

  if (reservation.status !== 'pending_owner_approval') {
    return { ok: false, error: `Cannot approve a reservation with status: ${reservation.status}` }
  }

  const result = await confirmReservation(code, `admin:${session.email}`)
  if (!result.ok) return result

  await db
    .update(reservations)
    .set({ ownerDecisionAt: new Date(), updatedAt: new Date() })
    .where(eq(reservations.code, code))

  await sendConfirmationEmail(code)

  logger.info('admin.reservation.approved', { code, by: session.email })

  revalidatePath(`/admin/reservations/${code}`)
  revalidatePath('/admin/reservations')
  revalidatePath('/admin')

  return { ok: true }
}

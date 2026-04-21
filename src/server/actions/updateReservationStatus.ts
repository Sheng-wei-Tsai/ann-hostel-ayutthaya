'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { reservations } from '@db/schema'
import { eq } from 'drizzle-orm'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  code: z.string().min(1),
  status: z.enum(['checkedin', 'checkedout', 'noshow', 'cancelled']),
})

export async function updateReservationStatus(
  input: z.infer<typeof schema>,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession()

  const parsed = schema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Invalid input.' }
  }

  const { code, status } = parsed.data

  const now = new Date()
  const extra: Record<string, unknown> = {}

  if (status === 'checkedin') extra.checkedInAt = now
  if (status === 'checkedout') extra.checkedOutAt = now
  if (status === 'cancelled') extra.cancelledAt = now

  const db = getDb()
  await db
    .update(reservations)
    .set({ status, updatedAt: now, ...extra })
    .where(eq(reservations.code, code))

  logger.info('admin.reservation.status', { code, status, by: session.email })

  revalidatePath(`/admin/reservations/${code}`)
  revalidatePath('/admin/reservations')
  revalidatePath('/admin')

  return { ok: true }
}

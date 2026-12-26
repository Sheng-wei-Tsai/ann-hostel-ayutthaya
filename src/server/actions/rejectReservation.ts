'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { rejectPendingReservation } from './rejectPendingReservation'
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
  const result = await rejectPendingReservation(code, `admin:${session.email}`, reason)
  if (!result.ok) return result

  logger.info('admin.reservation.rejected', { code, by: session.email })

  revalidatePath(`/admin/reservations/${code}`)
  revalidatePath('/admin/reservations')
  revalidatePath('/admin')

  return { ok: true }
}

'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { blackouts } from '@db/schema'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  bedId: z.coerce.number().int().positive(),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().max(200).optional(),
})

export async function createBlackout(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireAdminSession()

  const parsed = schema.safeParse({
    bedId: formData.get('bedId'),
    startsOn: formData.get('startsOn'),
    endsOn: formData.get('endsOn'),
    reason: formData.get('reason') || undefined,
  })

  if (!parsed.success) {
    return { ok: false, error: 'Invalid input: ' + (parsed.error.issues[0]?.message ?? 'Validation failed') }
  }

  const { bedId, startsOn, endsOn, reason } = parsed.data

  if (endsOn < startsOn) {
    return { ok: false, error: 'End date must be on or after start date.' }
  }

  const db = getDb()
  await db.insert(blackouts).values({
    bedId,
    startsOn,
    endsOn,
    reason: reason ?? null,
    createdBy: session.email,
  })

  logger.info('admin.blackout.created', { bedId, startsOn, endsOn, by: session.email })

  revalidatePath('/admin')
  revalidatePath('/admin/calendar')

  return { ok: true }
}

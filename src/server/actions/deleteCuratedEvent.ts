'use server'

import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getDb } from '@/lib/db'
import { curatedEvents } from '@db/schema'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function deleteCuratedEvent(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminSession()

  const parsed = schema.safeParse({ id: formData.get('id') })
  if (!parsed.success) {
    return { ok: false, error: 'Invalid event ID.' }
  }

  const db = getDb()
  const result = await db
    .delete(curatedEvents)
    .where(eq(curatedEvents.id, parsed.data.id))
    .returning({ id: curatedEvents.id })

  if (result.length === 0) {
    return { ok: false, error: 'Event not found.' }
  }

  logger.info('admin.curated_event.deleted', { id: parsed.data.id })

  revalidatePath('/admin/events')
  revalidatePath('/en/events')
  revalidatePath('/th/events')
  revalidatePath('/zh/events')

  redirect('/admin/events')
}

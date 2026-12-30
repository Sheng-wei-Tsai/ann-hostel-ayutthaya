'use server'

import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { eventDateTime } from '@/lib/event-date-time'
import { curatedEvents } from '@db/schema'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  id: z.coerce.number().int().positive(),
  titleEn: z.string().min(1).max(200),
  titleTh: z.string().max(200).default(''),
  titleZh: z.string().max(200).default(''),
  descriptionEn: z.string().max(2000).default(''),
  descriptionTh: z.string().max(2000).default(''),
  descriptionZh: z.string().max(2000).default(''),
  venue: z.string().max(200).default(''),
  city: z.string().max(100).default('Ayutthaya'),
  eventDate: eventDateTime,
  endDate: eventDateTime.optional(),
  imageUrl: z.string().url().optional(),
  ticketUrl: z.string().url().optional(),
  priceMin: z.coerce.number().int().nonnegative().optional(),
  category: z.enum(['festival', 'market', 'concert', 'food', 'cultural', 'sports']).optional(),
  active: z.coerce.boolean().default(true),
})

export async function updateCuratedEvent(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminSession()

  const raw = {
    id: formData.get('id'),
    titleEn: formData.get('titleEn'),
    titleTh: formData.get('titleTh') || '',
    titleZh: formData.get('titleZh') || '',
    descriptionEn: formData.get('descriptionEn') || '',
    descriptionTh: formData.get('descriptionTh') || '',
    descriptionZh: formData.get('descriptionZh') || '',
    venue: formData.get('venue') || '',
    city: formData.get('city') || 'Ayutthaya',
    eventDate: formData.get('eventDate'),
    endDate: formData.get('endDate') || undefined,
    imageUrl: formData.get('imageUrl') || undefined,
    ticketUrl: formData.get('ticketUrl') || undefined,
    priceMin: formData.get('priceMin') || undefined,
    category: formData.get('category') || undefined,
    active: formData.get('active'),
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { id, ...fields } = parsed.data
  const db = getDb()

  const result = await db
    .update(curatedEvents)
    .set({
      ...fields,
      eventDate: new Date(fields.eventDate),
      endDate: fields.endDate ? new Date(fields.endDate) : null,
      updatedAt: new Date(),
    })
    .where(eq(curatedEvents.id, id))
    .returning({ id: curatedEvents.id })

  if (result.length === 0) {
    return { ok: false, error: 'Event not found.' }
  }

  logger.info('admin.curated_event.updated', { id, title: parsed.data.titleEn })

  revalidatePath('/admin/events')
  revalidatePath(`/admin/events/${id}/edit`)
  revalidatePath('/en/events')
  revalidatePath('/th/events')
  revalidatePath('/zh/events')

  return { ok: true }
}

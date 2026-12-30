'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { getDb } from '@/lib/db'
import { eventDateTime } from '@/lib/event-date-time'
import { curatedEvents } from '@db/schema'
import { requireAdminSession } from '@/server/auth'
import { logger } from '@/lib/logger'

const schema = z.object({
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
})

export async function createCuratedEvent(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string; id?: number }> {
  await requireAdminSession()

  const raw = {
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
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const db = getDb()
  const [row] = await db
    .insert(curatedEvents)
    .values({
      ...parsed.data,
      eventDate: new Date(parsed.data.eventDate),
      endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
      source: 'admin',
    })
    .returning({ id: curatedEvents.id })

  logger.info('admin.curated_event.created', { id: row?.id, title: parsed.data.titleEn })

  revalidatePath('/admin/events')
  revalidatePath('/en/events')
  revalidatePath('/th/events')
  revalidatePath('/zh/events')

  return { ok: true, id: row?.id }
}

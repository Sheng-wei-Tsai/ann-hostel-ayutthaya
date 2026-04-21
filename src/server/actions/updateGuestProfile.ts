'use server'

import { z } from 'zod'
import { requireGuestSession } from '@/server/guest-auth'
import { getDb } from '@/lib/db'
import { guestAccounts } from '@db/schema'
import { eq } from 'drizzle-orm'

const schema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().max(30).optional(),
  country: z.string().max(60).optional(),
  gender: z.enum(['male', 'female']).optional(),
  idDocumentLast4: z.string().length(4).optional().or(z.literal('')),
  marketingOptIn: z.boolean().optional(),
})

export async function updateGuestProfile(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let session
  try {
    session = await requireGuestSession()
  } catch {
    return { ok: false, error: 'Not signed in.' }
  }

  const raw = {
    fullName: formData.get('fullName'),
    phone: formData.get('phone') ?? undefined,
    country: formData.get('country') ?? undefined,
    gender: formData.get('gender') ?? undefined,
    idDocumentLast4: formData.get('idDocumentLast4') ?? undefined,
    marketingOptIn: formData.get('marketingOptIn') === 'true',
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input.' }
  }

  const { fullName, phone, country, gender, idDocumentLast4, marketingOptIn } = parsed.data
  const db = getDb()

  await db
    .update(guestAccounts)
    .set({
      fullName,
      phone: phone || null,
      country: country || null,
      gender: gender ?? null,
      idDocumentLast4: idDocumentLast4 || null,
      marketingOptIn: marketingOptIn ?? false,
    })
    .where(eq(guestAccounts.id, session.accountId))

  return { ok: true }
}

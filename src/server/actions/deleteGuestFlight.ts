'use server'

import { z } from 'zod'
import { eq, and } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { savedFlights } from '@db/schema'
import { requireGuestSession } from '@/server/guest-auth'
import { logger } from '@/lib/logger'

const schema = z.object({
  flightId: z.coerce.number().int().positive(),
})

export async function deleteGuestFlight(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireGuestSession().catch(() => null)
  if (!session) return { ok: false, error: 'Please sign in.' }

  const parsed = schema.safeParse({ flightId: formData.get('flightId') })
  if (!parsed.success) return { ok: false, error: 'Invalid flight ID.' }

  const db = getDb()
  const result = await db
    .delete(savedFlights)
    .where(
      and(
        eq(savedFlights.id, parsed.data.flightId),
        eq(savedFlights.accountId, session.accountId),  // ownership check
      ),
    )
    .returning({ id: savedFlights.id })

  if (result.length === 0) {
    return { ok: false, error: 'Flight not found or not yours.' }
  }

  logger.info('guest.flight.deleted', { accountId: session.accountId, flightId: parsed.data.flightId })
  return { ok: true }
}

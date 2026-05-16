'use server'

import { z } from 'zod'
import { getDb } from '@/lib/db'
import { savedFlights } from '@db/schema'
import { requireGuestSession } from '@/server/guest-auth'
import { logger } from '@/lib/logger'
import { lookupFlightAerodatabox } from '@/lib/aerodatabox'
import { lookupFlight } from '@/lib/aviation'

const schema = z.object({
  flightNumber: z.string().min(2).max(10).transform((s) => s.toUpperCase()),
  arrivalAirport: z.enum(['BKK', 'DMK']),
  arrivalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(200).optional(),
})

export async function saveGuestFlight(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await requireGuestSession().catch(() => null)
  if (!session) return { ok: false, error: 'Please sign in to save flights.' }

  const parsed = schema.safeParse({
    flightNumber: formData.get('flightNumber'),
    arrivalAirport: formData.get('arrivalAirport'),
    arrivalDate: formData.get('arrivalDate'),
    notes: formData.get('notes') || undefined,
  })

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }

  const { flightNumber, arrivalAirport, arrivalDate, notes } = parsed.data

  // Enrich with flight metadata — try AeroDataBox first, then AviationStack
  const details =
    (await lookupFlightAerodatabox(flightNumber, arrivalDate)) ??
    (await lookupFlight(flightNumber, arrivalDate)) ??
    null

  try {
    const db = getDb()
    await db
      .insert(savedFlights)
      .values({
        accountId: session.accountId,
        flightNumber,
        arrivalAirport,
        arrivalDate,
        notes: notes ?? null,
        airlineName: details?.airlineName ?? null,
        departureCity: details?.departureCity ?? null,
        scheduledArrival: details?.scheduledArrival ?? null,
      })
      .onConflictDoNothing()

    logger.info('guest.flight.saved', { accountId: session.accountId, flightNumber })
    return { ok: true }
  } catch {
    return { ok: false, error: 'Could not save flight. Please try again.' }
  }
}

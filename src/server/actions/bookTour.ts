'use server'

import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { getDb } from '@/lib/db'
import { tours, tourBookings, guests, auditLog } from '@db/schema'
import { logger } from '@/lib/logger'
import { bookingLimiter } from '@/lib/ratelimit'
import { onlineBookingEnabled } from '@/lib/online-booking'
import { serverMessage } from '@/lib/server-message'

const schema = z.object({
  tourSlug: z.string().min(1),
  tourDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  partySize: z.number().int().min(1).max(12),
  guest: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email('Invalid email'),
    phone: z.string().max(30).optional(),
    gender: z.enum(['male', 'female']),
  }),
  reservationCode: z.string().optional(),  // attach to existing reservation if provided
})

export type BookTourInput = z.infer<typeof schema>

export type BookTourResult =
  | { ok: true; tourBookingId: number; totalThb: number }
  | { ok: false; error: string }

export async function bookTour(raw: unknown): Promise<BookTourResult> {
  // Tour bookings are saved as confirmed, so refuse them on the same terms as beds.
  if (!onlineBookingEnabled()) {
    return { ok: false, error: serverMessage('en', 'errors.onlineBookingOff') }
  }

  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }
  const input = parsed.data

  const headerStore = await headers()
  const ip =
    headerStore.get('x-vercel-forwarded-for') ??
    headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  const { success: withinLimit } = await bookingLimiter.limit(`tour-booking:${ip}`)
  if (!withinLimit) {
    return { ok: false, error: 'Too many requests, try again later.' }
  }

  const db = getDb()

  const [tour] = await db
    .select()
    .from(tours)
    .where(eq(tours.slug, input.tourSlug))
    .limit(1)

  if (!tour || !tour.active) {
    return { ok: false, error: 'Tour not found or no longer available' }
  }

  if (input.partySize > tour.maxPax) {
    return {
      ok: false,
      error: `This tour allows a maximum of ${tour.maxPax} people per booking`,
    }
  }

  const totalThb = tour.priceThb * input.partySize

  try {
    const tourBookingId = await db.transaction(async (tx) => {
      // Upsert guest
      const [guest] = await tx
        .insert(guests)
        .values({
          fullName: input.guest.fullName,
          email: input.guest.email,
          phone: input.guest.phone,
          gender: input.guest.gender,
        })
        .onConflictDoNothing()
        .returning({ id: guests.id })

      let guestId: number
      if (guest) {
        guestId = guest.id
      } else {
        const existing = await tx
          .select({ id: guests.id })
          .from(guests)
          .where(eq(guests.email, input.guest.email))
          .limit(1)
        if (!existing[0]) throw new Error('Guest upsert failed')
        guestId = existing[0].id
      }

      const [booking] = await tx
        .insert(tourBookings)
        .values({
          guestId,
          tourId: tour.id,
          tourDate: input.tourDate,
          partySize: input.partySize,
          totalThb,
          status: 'confirmed',  // Tour bookings confirmed immediately (pay at venue)
        })
        .returning({ id: tourBookings.id })

      if (!booking) throw new Error('Tour booking insert failed')

      await tx.insert(auditLog).values({
        actor: input.guest.email,
        action: 'tour_booking.created',
        entity: 'tour_bookings',
        entityId: booking.id,
        diff: { tourSlug: input.tourSlug, tourDate: input.tourDate, partySize: input.partySize },
      })

      return booking.id
    })

    logger.info('tour_booking.created', { tourBookingId, slug: input.tourSlug, date: input.tourDate })
    return { ok: true, tourBookingId, totalThb }
  } catch (err) {
    logger.error('tour_booking.failed', { error: String(err) })
    return { ok: false, error: 'Could not book tour. Please try again.' }
  }
}

'use server'

// Creates a pending reservation + Stripe Payment Intent for the deposit.
// Guest locks the beds for up to 10 minutes while completing payment.
// The UNIQUE(bed_id, night) constraint is the final arbiter — if two guests
// race, only one INSERT succeeds; the other receives a typed conflict error.

import { z } from 'zod'
import { and, eq, inArray, gte, lte } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { beds, guests, reservations, reservationBeds, rooms } from '@db/schema'
import { calculateNights, calculateTotal, calculateDeposit } from '@/lib/pricing'
import { generateConfirmationCode } from '@/lib/utils'
import { createDepositPaymentIntent } from '@/lib/stripe'
import { logger } from '@/lib/logger'

const PENDING_TTL_MS = 10 * 60 * 1000  // 10 minutes

// ─── Input schema ─────────────────────────────────────────────────────────────

const schema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  bedIds: z.array(z.number().int().positive()).min(1).max(4),
  guest: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email(),
    phone: z.string().max(30).optional(),
    country: z.string().max(60).optional(),
    gender: z.enum(['male', 'female']),
    idDocumentLast4: z.string().length(4).optional(),
    marketingOptIn: z.boolean().default(false),
  }),
  locale: z.enum(['en', 'th', 'zh']).default('en'),
})

export type CreatePendingReservationInput = z.infer<typeof schema>

export type CreatePendingReservationResult =
  | { ok: true; reservationCode: string; clientSecret: string; totalThb: number; depositThb: number }
  | { ok: false; error: string }

// ─── Action ───────────────────────────────────────────────────────────────────

export async function createPendingReservation(
  raw: unknown
): Promise<CreatePendingReservationResult> {
  // 1. Validate input
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.errors[0]?.message ?? 'Invalid input' }
  }
  const input = parsed.data

  if (input.checkIn >= input.checkOut) {
    return { ok: false, error: 'Check-out must be after check-in' }
  }

  const nights = calculateNights(input.checkIn, input.checkOut)
  if (nights < 1 || nights > 30) {
    return { ok: false, error: 'Stay must be between 1 and 30 nights' }
  }

  const db = getDb()

  // 2. Load requested beds and verify they exist + are active
  const requestedBeds = await db
    .select({ id: beds.id, roomId: beds.roomId, label: beds.label, status: beds.status })
    .from(beds)
    .where(inArray(beds.id, input.bedIds))

  if (requestedBeds.length !== input.bedIds.length) {
    return { ok: false, error: 'One or more beds not found' }
  }

  const inactiveBed = requestedBeds.find((b) => b.status !== 'active')
  if (inactiveBed) {
    return { ok: false, error: `Bed ${inactiveBed.label} is currently unavailable` }
  }

  // 3. Gender invariant — all selected beds must match the guest's gender
  const roomIds = [...new Set(requestedBeds.map((b) => b.roomId))]
  const roomRows = await db
    .select({ id: rooms.id, gender: rooms.gender, priceThb: rooms.priceThb })
    .from(rooms)
    .where(inArray(rooms.id, roomIds))

  const roomGenderMap = new Map(roomRows.map((r) => [r.id, r.gender]))

  for (const bed of requestedBeds) {
    const roomGender = roomGenderMap.get(bed.roomId)
    if (roomGender !== input.guest.gender) {
      return {
        ok: false,
        error: `Bed ${bed.label} is in a ${roomGender} dormitory but guest is ${input.guest.gender}`,
      }
    }
  }

  // 4. Check availability (advisory — DB constraint is the hard gate)
  // Build the list of nights that will be occupied
  const nightList = buildNightList(input.checkIn, input.checkOut)

  const conflictingRows = await db
    .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
    .from(reservationBeds)
    .innerJoin(reservations, eq(reservationBeds.reservationId, reservations.id))
    .where(
      and(
        inArray(reservationBeds.bedId, input.bedIds),
        gte(reservationBeds.night, input.checkIn),
        lte(reservationBeds.night, input.checkOut),
        inArray(reservations.status, ['pending', 'confirmed', 'checkedin'])
      )
    )

  if (conflictingRows.length > 0) {
    return { ok: false, error: 'One or more beds are already taken for the selected dates' }
  }

  // 5. Pricing — all selected beds are in the same room (gender checked above),
  //    so grab priceThb from the first room. All rooms are 350 THB currently.
  const pricePerNightThb = roomRows[0]?.priceThb ?? 350
  const depositPercent = parseInt(process.env.STRIPE_DEPOSIT_PERCENT ?? '30', 10)
  const totalThb = calculateTotal(input.bedIds.length, nights, pricePerNightThb)
  const depositThb = calculateDeposit(totalThb, depositPercent)
  const code = generateConfirmationCode()
  const pendingExpiresAt = new Date(Date.now() + PENDING_TTL_MS)

  // 6. Write guest + reservation + bed rows in a transaction
  try {
    const reservationId = await db.transaction(async (tx) => {
      // Upsert guest by email (same guest may book again)
      const [guest] = await tx
        .insert(guests)
        .values({
          fullName: input.guest.fullName,
          email: input.guest.email,
          phone: input.guest.phone,
          country: input.guest.country,
          gender: input.guest.gender,
          idDocumentLast4: input.guest.idDocumentLast4,
          marketingOptIn: input.guest.marketingOptIn,
        })
        .onConflictDoNothing()
        .returning({ id: guests.id })

      // If the email already existed, look up the existing guest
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

      // Insert reservation
      const [reservation] = await tx
        .insert(reservations)
        .values({
          code,
          guestId,
          status: 'pending',
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          totalThb,
          depositThb,
          locale: input.locale,
          pendingExpiresAt,
        })
        .returning({ id: reservations.id })

      if (!reservation) throw new Error('Reservation insert failed')

      // Insert one row per bed × night — UNIQUE(bed_id, night) guards double-booking
      const bedNightRows = input.bedIds.flatMap((bedId) =>
        nightList.map((night) => ({
          reservationId: reservation.id,
          bedId,
          night,
        }))
      )
      await tx.insert(reservationBeds).values(bedNightRows)

      return reservation.id
    })

    logger.info('reservation.pending_created', { code, reservationId, beds: input.bedIds, nights })

    // 7. Create Stripe Payment Intent (outside transaction — can be retried)
    const pi = await createDepositPaymentIntent({
      amountThb: depositThb,
      reservationCode: code,
      guestEmail: input.guest.email,
      locale: input.locale,
    })

    // Store the PI id on the reservation
    await db
      .update(reservations)
      .set({ stripePaymentIntentId: pi.id, updatedAt: new Date() })
      .where(eq(reservations.code, code))

    logger.info('reservation.stripe_pi_created', { code, piId: pi.id })

    return {
      ok: true,
      reservationCode: code,
      clientSecret: pi.client_secret!,
      totalThb,
      depositThb,
    }
  } catch (err) {
    const message = String(err)
    // Postgres unique constraint violation = double-booking race
    if (message.includes('reservation_beds_bed_night_unique')) {
      logger.warn('reservation.double_booking_blocked', { beds: input.bedIds, checkIn: input.checkIn })
      return { ok: false, error: 'A bed you selected was just taken. Please choose another.' }
    }
    logger.error('reservation.create_failed', { error: message, beds: input.bedIds })
    return { ok: false, error: 'Could not create reservation. Please try again.' }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns YYYY-MM-DD strings for each night from checkIn up to (not including) checkOut. */
function buildNightList(checkIn: string, checkOut: string): string[] {
  const nights: string[] = []
  // Use UTC noon to avoid local-timezone boundary issues (matches availability.ts)
  const cursor = new Date(`${checkIn}T12:00:00Z`)
  const end = new Date(`${checkOut}T12:00:00Z`)
  while (cursor < end) {
    nights.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return nights
}

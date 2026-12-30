'use server'

// Creates a pending-owner-approval reservation.
// Beds are locked immediately via UNIQUE(bed_id, night); the owner then has
// 48 hours to approve (→ confirmed) or reject (→ cancelled, beds freed).

import { z } from 'zod'
import { headers } from 'next/headers'
import { and, eq, inArray, gte, lt } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { beds, blackouts, guests, reservations, reservationBeds, rooms } from '@db/schema'
import { bangkokDate } from '@/lib/stay-window'
import { calculateNights, calculateEffectiveTotal } from '@/lib/pricing'
import { generateConfirmationCode } from '@/lib/utils'
import { sendBookingRequestReceived, sendOwnerApprovalRequest } from '@/lib/email-tasks'
import { logger } from '@/lib/logger'
import { boundedArray } from '@/lib/bounded-array'
import { bookingLimiter } from '@/lib/ratelimit'
import { onlineBookingEnabled } from '@/lib/online-booking'
import { serverMessage } from '@/lib/server-message'

const PENDING_TTL_MS = 48 * 60 * 60 * 1000  // 48 hours — owner response window

// ─── Input schema ─────────────────────────────────────────────────────────────

const schema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  bedIds: boundedArray(z.number().int().positive(), { min: 1, max: 4 }),
  guest: z.object({
    fullName: z.string().min(2).max(120),
    email: z.string().email('Invalid email'),
    phone: z.string().max(30).optional(),
    country: z.string().max(60).optional(),
    gender: z.enum(['male', 'female']),
    idDocumentLast4: z.string().length(4).optional(),
    marketingOptIn: z.boolean().default(false),
  }),
  // zh-TW is accepted for backward compat but stored as zh (no TW translations yet)
  locale: z.preprocess(
    (v) => (v === 'zh-TW' ? 'zh' : v),
    z.enum(['en', 'th', 'zh'])
  ).default('en'),
})

export type CreatePendingReservationInput = z.infer<typeof schema>

export type CreatePendingReservationResult =
  | { ok: true; reservationCode: string; totalThb: number }
  | { ok: false; error: string }

// ─── Action ───────────────────────────────────────────────────────────────────

export async function createPendingReservation(
  raw: unknown
): Promise<CreatePendingReservationResult> {
  // The page hides the form when booking is off, but this action stays callable.
  if (!onlineBookingEnabled()) {
    return { ok: false, error: serverMessage((raw as { locale?: unknown } | null | undefined)?.locale, 'errors.onlineBookingOff') }
  }

  // 1. Validate input
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }
  }
  const input = parsed.data

  const today = bangkokDate()
  if (!z.string().date().safeParse(input.checkIn).success ||
      !z.string().date().safeParse(input.checkOut).success || input.checkIn < today) {
    return { ok: false, error: 'Invalid stay dates' }
  }

  if (input.checkIn >= input.checkOut) {
    return { ok: false, error: 'Check-out must be after check-in' }
  }

  const nights = calculateNights(input.checkIn, input.checkOut)
  if (nights < 1 || nights > 30) {
    return { ok: false, error: 'Stay must be between 1 and 30 nights' }
  }

  const headerStore = await headers()
  // x-vercel-forwarded-for is set by Vercel edge and is not client-spoofable.
  // Fall back to x-forwarded-for only for non-Vercel environments.
  const ip =
    headerStore.get('x-vercel-forwarded-for') ??
    headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    headerStore.get('x-real-ip') ??
    'unknown'
  const { success: withinLimit } = await bookingLimiter.limit(`booking:${ip}`)
  if (!withinLimit) {
    return { ok: false, error: 'Too many requests, try again later.' }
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

  // 4. Advisory availability check (DB constraint is the hard gate)
  const nightList = buildNightList(input.checkIn, input.checkOut)

  const conflictingRows = await db
    .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
    .from(reservationBeds)
    .innerJoin(reservations, eq(reservationBeds.reservationId, reservations.id))
    .where(
      and(
        inArray(reservationBeds.bedId, input.bedIds),
        gte(reservationBeds.night, input.checkIn),
        lt(reservationBeds.night, input.checkOut),
        inArray(reservations.status, ['pending', 'pending_owner_approval', 'confirmed', 'checkedin'])
      )
    )

  if (conflictingRows.length > 0) {
    return { ok: false, error: 'One or more beds are already taken for the selected dates' }
  }

  // 4b. Blackout overlap check (date-range hold by admin or maintenance window).
  // DB also enforces this via trigger in migration 0012 — this is the user-facing path.
  const blackoutHits = await db
    .select({ bedId: blackouts.bedId, startsOn: blackouts.startsOn, endsOn: blackouts.endsOn })
    .from(blackouts)
    .where(
      and(
        inArray(blackouts.bedId, input.bedIds),
        // overlap test: blackout.startsOn < checkOut AND blackout.endsOn >= checkIn
        lt(blackouts.startsOn, input.checkOut),
        gte(blackouts.endsOn, input.checkIn),
      )
    )

  if (blackoutHits.length > 0) {
    return { ok: false, error: 'One or more beds are unavailable on those dates' }
  }

  // 5. Pricing — apply weekly discount server-side so stored totalThb matches UI.
  const pricePerNightThb = roomRows[0]?.priceThb ?? 350
  const { effectiveRateThb, totalThb, weeklyApplied } = calculateEffectiveTotal(
    input.bedIds.length,
    nights,
    pricePerNightThb,
  )
  const code = generateConfirmationCode()
  const pendingExpiresAt = new Date(Date.now() + PENDING_TTL_MS)

  // 6. Write guest + reservation + bed rows in a transaction
  try {
    const reservationId = await db.transaction(async (tx) => {
      // Upsert guest by email. UNIQUE(guests.email) added in migration 0012 means
      // onConflictDoUpdate refreshes the latest contact details for returning guests.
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
        .onConflictDoUpdate({
          target: guests.email,
          set: {
            fullName: input.guest.fullName,
            phone: input.guest.phone,
            country: input.guest.country,
            gender: input.guest.gender,
            idDocumentLast4: input.guest.idDocumentLast4,
            marketingOptIn: input.guest.marketingOptIn,
          },
        })
        .returning({ id: guests.id })

      if (!guest) throw new Error('Guest upsert failed')
      const guestId = guest.id

      const [reservation] = await tx
        .insert(reservations)
        .values({
          code,
          guestId,
          status: 'pending_owner_approval',
          checkIn: input.checkIn,
          checkOut: input.checkOut,
          nightlyRateThb: effectiveRateThb,
          totalThb,
          depositThb: 0,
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

    logger.info('reservation.request_created', { code, reservationId, beds: input.bedIds, nights, weeklyApplied, effectiveRateThb, totalThb })

    // 7. Fire notification emails (outside transaction — non-fatal if they fail)
    await Promise.allSettled([
      sendBookingRequestReceived(code),
      sendOwnerApprovalRequest(code),
    ])

    return { ok: true, reservationCode: code, totalThb }
  } catch (err) {
    const message = String(err)
    if (message.includes('reservation_beds_bed_night_unique')) {
      logger.warn('reservation.double_booking_blocked', { beds: input.bedIds, checkIn: input.checkIn })
      return { ok: false, error: 'A bed you selected was just taken. Please choose another.' }
    }
    logger.error('reservation.create_failed', { error: message, beds: input.bedIds })
    return { ok: false, error: 'Could not create reservation. Please try again.' }
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildNightList(checkIn: string, checkOut: string): string[] {
  const nights: string[] = []
  const cursor = new Date(`${checkIn}T12:00:00Z`)
  const end = new Date(`${checkOut}T12:00:00Z`)
  while (cursor < end) {
    nights.push(cursor.toISOString().slice(0, 10))
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return nights
}

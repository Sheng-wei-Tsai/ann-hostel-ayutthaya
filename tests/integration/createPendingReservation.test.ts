// Integration test: createPendingReservation server action.
// Tests DB writes, gender invariant, double-booking guard, and owner-approval flow.
// External deps (email, logger) are stubbed — no real network calls.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb, getBedIdByLabel, seedGuest, seedReservation, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

// ─── Stub external dependencies ──────────────────────────────────────────────

vi.mock('@/lib/email-tasks', () => ({
  sendBookingRequestReceived: vi.fn().mockResolvedValue(undefined),
  sendOwnerApprovalRequest: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), alert: vi.fn() },
}))

// ─── Override getDb to return our test db ─────────────────────────────────────

let db: TestDb

vi.mock('@/lib/db', () => ({
  getDb: () => db,
}))

// Import after mocks are set up
const { createPendingReservation } = await import('@/server/actions/createPendingReservation')

beforeEach(async () => {
  db = await createTestDb()
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    checkIn: '2027-05-01',
    checkOut: '2027-05-03',
    bedIds: [] as number[],  // caller must supply
    guest: {
      fullName: 'Test Guest',
      email: `guest-${Date.now()}@example.com`,
      gender: 'male' as const,
      marketingOptIn: false,
    },
    locale: 'en' as const,
    ...overrides,
  }
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('createPendingReservation', () => {
  it('creates a pending_owner_approval reservation and returns reservationCode', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const input = makeInput({ bedIds: [bedId] })

    const result = await createPendingReservation(input)

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.reservationCode).toBeTruthy()
    expect(result.totalThb).toBe(700)   // 1 bed × 2 nights × 350
  })

  it('writes a pending_owner_approval reservation row to the DB', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const input = makeInput({ bedIds: [bedId] })

    const result = await createPendingReservation(input)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const [row] = await db
      .select({ status: schema.reservations.status, depositThb: schema.reservations.depositThb })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, result.reservationCode))

    expect(row!.status).toBe('pending_owner_approval')
    expect(row!.depositThb).toBe(0)
  })

  it('writes reservation_beds rows for each night', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'C')
    const input = makeInput({
      bedIds: [bedId],
      checkIn: '2027-05-01',
      checkOut: '2027-05-04',  // 3 nights
    })

    const result = await createPendingReservation(input)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const [reservation] = await db
      .select({ id: schema.reservations.id })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, result.reservationCode))

    const bedRows = await db
      .select()
      .from(schema.reservationBeds)
      .where(eq(schema.reservationBeds.reservationId, reservation!.id))

    expect(bedRows.length).toBe(3) // one row per night
  })

  it('returns ok: false when check-out is before check-in', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const result = await createPendingReservation(
      makeInput({ bedIds: [bedId], checkIn: '2027-05-03', checkOut: '2027-05-01' })
    )
    expect(result.ok).toBe(false)
  })

  it('returns ok: false when check-in equals check-out', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const result = await createPendingReservation(
      makeInput({ bedIds: [bedId], checkIn: '2027-05-01', checkOut: '2027-05-01' })
    )
    expect(result.ok).toBe(false)
  })

  it('returns ok: false when bed does not exist', async () => {
    const result = await createPendingReservation(
      makeInput({ bedIds: [99999] })
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/not found/)
  })

  it('enforces gender invariant — male guest cannot book female dorm', async () => {
    const femaleBedId = await getBedIdByLabel(db, 'female-dorm', 'A')
    const result = await createPendingReservation(
      makeInput({
        bedIds: [femaleBedId],
        guest: {
          fullName: 'Male Guest',
          email: `male-${Date.now()}@example.com`,
          gender: 'male',
          marketingOptIn: false,
        },
      })
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/dormitory/i)
  })

  it('enforces gender invariant — female guest cannot book male dorm', async () => {
    const maleBedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const result = await createPendingReservation(
      makeInput({
        bedIds: [maleBedId],
        guest: {
          fullName: 'Female Guest',
          email: `female-${Date.now()}@example.com`,
          gender: 'female',
          marketingOptIn: false,
        },
      })
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/dormitory/i)
  })

  it('blocks booking a bed that is already occupied for those dates', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'D')
    const guest = await seedGuest(db, { gender: 'male' })
    await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-05-01',
      checkOut: '2027-05-03',
      status: 'confirmed',
    })

    const result = await createPendingReservation(
      makeInput({ bedIds: [bedId] })
    )
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/already taken/i)
  })

  it('allows booking the same bed for non-overlapping dates', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest = await seedGuest(db, { gender: 'male' })
    await seedReservation(db, guest.id, [bedId], {
      checkIn: '2027-05-01',
      checkOut: '2027-05-03',
      status: 'confirmed',
    })

    const result = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-06-01',
        checkOut: '2027-06-03',
      })
    )
    expect(result.ok).toBe(true)
  })

  it('second booking with same email reuses the existing guest row (no duplicates)', async () => {
    // Regression for H2: previously a missing UNIQUE on guests.email left
    // onConflictDoNothing as dead code and created a new guest row per booking.
    const bedAId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const bedBId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const sharedEmail = `returning-${Date.now()}@example.com`

    const inputA = makeInput({
      bedIds: [bedAId],
      checkIn: '2027-07-01',
      checkOut: '2027-07-02',
      guest: { fullName: 'Test Guest', email: sharedEmail, gender: 'male', marketingOptIn: false },
    })
    const inputB = makeInput({
      bedIds: [bedBId],
      checkIn: '2027-08-01',
      checkOut: '2027-08-02',
      guest: { fullName: 'Updated Name', email: sharedEmail, gender: 'male', phone: '+66999999999', marketingOptIn: false },
    })

    const r1 = await createPendingReservation(inputA)
    const r2 = await createPendingReservation(inputB)

    expect(r1.ok).toBe(true)
    expect(r2.ok).toBe(true)

    const guestRows = await db
      .select({ id: schema.guests.id, fullName: schema.guests.fullName, phone: schema.guests.phone })
      .from(schema.guests)
      .where(eq(schema.guests.email, sharedEmail))

    expect(guestRows.length).toBe(1)
    expect(guestRows[0]!.fullName).toBe('Updated Name')
    expect(guestRows[0]!.phone).toBe('+66999999999')
  })

  it('applies the weekly rate server-side for 7+ night stays', async () => {
    // Regression for C2: UI showed weekly-discounted total but stored total used flat rate.
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const result = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-10-01',
        checkOut: '2027-10-08', // 7 nights
      })
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return

    // 7 nights × 300 THB weekly rate = 2100 (not 7 × 350 = 2450)
    expect(result.totalThb).toBe(2100)

    const [row] = await db
      .select({ totalThb: schema.reservations.totalThb, nightlyRateThb: schema.reservations.nightlyRateThb })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, result.reservationCode))

    expect(row!.totalThb).toBe(2100)
    expect(row!.nightlyRateThb).toBe(300)
  })

  it('keeps the standard rate for stays shorter than the weekly threshold', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const result = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-10-15',
        checkOut: '2027-10-21', // 6 nights — below the 7-night threshold
      })
    )
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.totalThb).toBe(6 * 350)

    const [row] = await db
      .select({ totalThb: schema.reservations.totalThb, nightlyRateThb: schema.reservations.nightlyRateThb })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, result.reservationCode))

    expect(row!.nightlyRateThb).toBe(350)
  })

  it('rejects a booking that overlaps an active blackout window', async () => {
    // Regression for H1: blackouts were not checked server-side.
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'C')

    await db.insert(schema.blackouts).values({
      bedId,
      startsOn: '2027-11-10',
      endsOn: '2027-11-12',
      reason: 'Maintenance',
    })

    const result = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-11-09',
        checkOut: '2027-11-13', // overlaps the blackout
      })
    )

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/unavailable/i)
  })

  it('allows bookings adjacent to but not overlapping a blackout', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'D')

    await db.insert(schema.blackouts).values({
      bedId,
      startsOn: '2027-12-10',
      endsOn: '2027-12-12',
      reason: 'Maintenance',
    })

    // Check-out on the first day of the blackout is fine — night = check-out is not occupied.
    const result = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-12-08',
        checkOut: '2027-12-10',
      })
    )

    expect(result.ok).toBe(true)
  })

  it('lets a previously-occupied bed×night be rebooked after the rows are freed (regression for C1)', async () => {
    // End-to-end regression for C1: occupy → free reservation_beds → re-book SAME slot.
    // cancelReservation.test covers the action-level path; this verifies that
    // createPendingReservation accepts the slot once the previous rows are gone.
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')

    const first = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-06-01',
        checkOut: '2027-06-02',
        guest: { fullName: 'Alpha Guest', email: `first-${Date.now()}@x.com`, gender: 'male', marketingOptIn: false },
      })
    )
    if (!first.ok) throw new Error(`first booking failed: ${first.error}`)

    // Simulate the post-cancellation state: status flipped + bed slots freed.
    const [r] = await db
      .select({ id: schema.reservations.id })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, first.reservationCode))
    await db.update(schema.reservations).set({ status: 'cancelled' }).where(eq(schema.reservations.id, r!.id))
    await db.delete(schema.reservationBeds).where(eq(schema.reservationBeds.reservationId, r!.id))

    const second = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-06-01',
        checkOut: '2027-06-02',
        guest: { fullName: 'Beta Guest', email: `second-${Date.now()}@x.com`, gender: 'male', marketingOptIn: false },
      })
    )

    expect(second.ok).toBe(true)
  })

  it('returns ok: false for invalid Zod input', async () => {
    const result = await createPendingReservation({ invalid: 'data' })
    expect(result.ok).toBe(false)
  })

  it('concurrent conflict: exactly one booking succeeds when two race for same bed+night', async () => {
    // Golden scenario #2 — simulates two guests booking the same bed simultaneously.
    // The UNIQUE(bed_id, night) constraint ensures exactly one INSERT wins.
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')

    const [r1, r2] = await Promise.all([
      createPendingReservation(
        makeInput({
          bedIds: [bedId],
          checkIn: '2027-09-01',
          checkOut: '2027-09-02',
          guest: { fullName: 'Guest One', email: `race-a-${Date.now()}@example.com`, gender: 'male', marketingOptIn: false },
        })
      ),
      createPendingReservation(
        makeInput({
          bedIds: [bedId],
          checkIn: '2027-09-01',
          checkOut: '2027-09-02',
          guest: { fullName: 'Guest Two', email: `race-b-${Date.now()}@example.com`, gender: 'male', marketingOptIn: false },
        })
      ),
    ])

    const successes = [r1, r2].filter((r) => r.ok)
    const failures = [r1, r2].filter((r) => !r.ok)

    expect(successes.length).toBe(1)
    expect(failures.length).toBe(1)

    // Verify only one reservation_beds row was written for that bed+night
    const bedNightRows = await db
      .select()
      .from(schema.reservationBeds)
      .where(eq(schema.reservationBeds.bedId, bedId))

    expect(bedNightRows.length).toBe(1)
  })
})

it.each(['2001-01-01', '2027-02-30'])('rejects invalid or past arrival %s before querying inventory', async checkIn => {
  const result = await createPendingReservation(makeInput({ checkIn, checkOut: checkIn === '2001-01-01' ? '2001-01-02' : '2027-03-05', bedIds: [1] }))
  expect(result.ok).toBe(false)
})

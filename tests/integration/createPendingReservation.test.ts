// Integration test: createPendingReservation server action.
// Tests DB writes, gender invariant, double-booking guard, and Stripe PI creation.
// Stripe and external deps are stubbed — no real network calls.

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eq } from 'drizzle-orm'
import { createTestDb, getBedIdByLabel, seedGuest, seedReservation, type TestDb } from '../fixtures/db'
import * as schema from '@db/schema'

// ─── Stub external dependencies ──────────────────────────────────────────────

vi.mock('@/lib/stripe', () => ({
  createDepositPaymentIntent: vi.fn().mockImplementation(() =>
    Promise.resolve({
      id: `pi_test_${Date.now()}_${Math.random().toString(36).slice(2)}`,
      client_secret: 'pi_test_mock_secret_xyz',
    })
  ),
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
  it('creates a pending reservation and returns clientSecret', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const input = makeInput({ bedIds: [bedId] })

    const result = await createPendingReservation(input)

    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.reservationCode).toBeTruthy()
    expect(result.clientSecret).toBe('pi_test_mock_secret_xyz')  // matches mock
    expect(result.totalThb).toBe(700)   // 1 bed × 2 nights × 350
    expect(result.depositThb).toBe(210) // 30% of 700
  })

  it('writes a pending reservation row to the DB', async () => {
    const bedId = await getBedIdByLabel(db, 'male-dorm', 'B')
    const input = makeInput({ bedIds: [bedId] })

    const result = await createPendingReservation(input)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    const [row] = await db
      .select({ status: schema.reservations.status, stripePaymentIntentId: schema.reservations.stripePaymentIntentId })
      .from(schema.reservations)
      .where(eq(schema.reservations.code, result.reservationCode))

    expect(row!.status).toBe('pending')
    expect(row!.stripePaymentIntentId).toMatch(/^pi_test_/)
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

    // Different dates — should succeed
    const result = await createPendingReservation(
      makeInput({
        bedIds: [bedId],
        checkIn: '2027-06-01',
        checkOut: '2027-06-03',
      })
    )
    expect(result.ok).toBe(true)
  })

  it('second booking with same email creates a second guest snapshot row', async () => {
    // Each booking is an independent snapshot (name/phone can differ per trip).
    // Identity deduplication is the responsibility of guestAccounts, not guests.
    // guests.email has no UNIQUE constraint in production.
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
      guest: { fullName: 'Test Guest', email: sharedEmail, gender: 'male', marketingOptIn: false },
    })

    const r1 = await createPendingReservation(inputA)
    const r2 = await createPendingReservation(inputB)

    expect(r1.ok).toBe(true)
    expect(r2.ok).toBe(true)

    // Two separate bookings → two snapshot rows (no UNIQUE on email)
    const guestRows = await db
      .select({ id: schema.guests.id })
      .from(schema.guests)
      .where(eq(schema.guests.email, sharedEmail))

    expect(guestRows.length).toBe(2)
  })

  it('returns ok: false for invalid Zod input', async () => {
    const result = await createPendingReservation({ invalid: 'data' })
    expect(result.ok).toBe(false)
  })
})

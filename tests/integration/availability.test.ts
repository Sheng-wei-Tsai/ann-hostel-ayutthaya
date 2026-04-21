// Integration test: availability queries against a real (in-memory) schema.
// Tests the SSE availability route logic using the actual DB layer.

import { describe, it, expect, beforeEach } from 'vitest'
import { eq, inArray } from 'drizzle-orm'
import {
  createTestDb,
  seedGuest,
  seedReservation,
  getBedIdByLabel,
  type TestDb,
} from '../fixtures/db'
import * as schema from '@db/schema'
import {
  getNightsInRange,
  isBedAvailable,
  getAvailableBedsForRange,
  countAvailableBedsForRange,
  type OccupiedNight,
  type BlackoutPeriod,
  type BedInfo,
} from '@/lib/availability'

let db: TestDb

beforeEach(async () => {
  db = await createTestDb()
})

// ─── DB-backed availability queries ──────────────────────────────────────────

describe('DB availability: no bookings', () => {
  it('returns 8 available beds when nothing is booked', async () => {
    const bedRows = await db
      .select({
        id: schema.beds.id,
        roomId: schema.beds.roomId,
        label: schema.beds.label,
        status: schema.beds.status,
        gender: schema.rooms.gender,
      })
      .from(schema.beds)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.beds.roomId))

    const beds: BedInfo[] = bedRows.map((b) => ({
      id: b.id,
      roomId: b.roomId,
      label: b.label,
      status: b.status,
      gender: b.gender,
    }))

    const count = countAvailableBedsForRange(beds, [], [], '2026-07-01', '2026-07-03')
    expect(count).toBe(8)
  })
})

describe('DB availability: with bookings', () => {
  it('reduces available beds after a reservation is created', async () => {
    const maleAId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest = await seedGuest(db, { gender: 'male' })
    await seedReservation(db, guest.id, [maleAId], {
      checkIn: '2026-07-01',
      checkOut: '2026-07-03',
      status: 'confirmed',
    })

    // Fetch occupied nights from DB
    const occupied = await db
      .select({
        bedId: schema.reservationBeds.bedId,
        night: schema.reservationBeds.night,
      })
      .from(schema.reservationBeds)
      .innerJoin(
        schema.reservations,
        eq(schema.reservations.id, schema.reservationBeds.reservationId),
      )
      .where(inArray(schema.reservations.status, ['confirmed', 'pending', 'checkedin']))

    const bedRows = await db
      .select({
        id: schema.beds.id,
        roomId: schema.beds.roomId,
        label: schema.beds.label,
        status: schema.beds.status,
        gender: schema.rooms.gender,
      })
      .from(schema.beds)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.beds.roomId))

    const beds: BedInfo[] = bedRows.map((b) => ({
      id: b.id,
      roomId: b.roomId,
      label: b.label,
      status: b.status,
      gender: b.gender,
    }))

    const occupiedNights: OccupiedNight[] = occupied.map((o) => ({
      bedId: o.bedId,
      night: o.night,
    }))

    const count = countAvailableBedsForRange(beds, occupiedNights, [], '2026-07-01', '2026-07-03')
    expect(count).toBe(7) // 8 beds - 1 booked
  })

  it('cancelled reservations do NOT reduce availability', async () => {
    const maleAId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest = await seedGuest(db, { gender: 'male' })
    await seedReservation(db, guest.id, [maleAId], {
      checkIn: '2026-07-01',
      checkOut: '2026-07-03',
      status: 'cancelled',
    })

    const occupied = await db
      .select({
        bedId: schema.reservationBeds.bedId,
        night: schema.reservationBeds.night,
      })
      .from(schema.reservationBeds)
      .innerJoin(
        schema.reservations,
        eq(schema.reservations.id, schema.reservationBeds.reservationId),
      )
      .where(inArray(schema.reservations.status, ['confirmed', 'pending', 'checkedin']))

    const bedRows = await db
      .select({
        id: schema.beds.id,
        roomId: schema.beds.roomId,
        label: schema.beds.label,
        status: schema.beds.status,
        gender: schema.rooms.gender,
      })
      .from(schema.beds)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.beds.roomId))

    const beds: BedInfo[] = bedRows.map((b) => ({
      id: b.id,
      roomId: b.roomId,
      label: b.label,
      status: b.status,
      gender: b.gender,
    }))

    const count = countAvailableBedsForRange(beds, occupied.map(o => ({ bedId: o.bedId, night: o.night })), [], '2026-07-01', '2026-07-03')
    expect(count).toBe(8) // cancelled = no impact
  })

  it('correctly shows 0 available beds when all 8 are booked', async () => {
    const bedIds = await Promise.all([
      getBedIdByLabel(db, 'male-dorm', 'A'),
      getBedIdByLabel(db, 'male-dorm', 'B'),
      getBedIdByLabel(db, 'male-dorm', 'C'),
      getBedIdByLabel(db, 'male-dorm', 'D'),
    ])
    const femaleBedIds = await Promise.all([
      getBedIdByLabel(db, 'female-dorm', 'A'),
      getBedIdByLabel(db, 'female-dorm', 'B'),
      getBedIdByLabel(db, 'female-dorm', 'C'),
      getBedIdByLabel(db, 'female-dorm', 'D'),
    ])

    const maleGuest = await seedGuest(db, { gender: 'male', email: `male-${Date.now()}@test.com` })
    const femaleGuest = await seedGuest(db, { gender: 'female', email: `female-${Date.now()}@test.com` })

    await seedReservation(db, maleGuest.id, bedIds, { checkIn: '2026-07-01', checkOut: '2026-07-02', status: 'confirmed' })
    await seedReservation(db, femaleGuest.id, femaleBedIds, { checkIn: '2026-07-01', checkOut: '2026-07-02', status: 'confirmed' })

    const occupied = await db
      .select({ bedId: schema.reservationBeds.bedId, night: schema.reservationBeds.night })
      .from(schema.reservationBeds)
      .innerJoin(schema.reservations, eq(schema.reservations.id, schema.reservationBeds.reservationId))
      .where(inArray(schema.reservations.status, ['confirmed', 'pending', 'checkedin']))

    const bedRows = await db
      .select({ id: schema.beds.id, roomId: schema.beds.roomId, label: schema.beds.label, status: schema.beds.status, gender: schema.rooms.gender })
      .from(schema.beds)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.beds.roomId))

    const beds: BedInfo[] = bedRows.map((b) => ({ id: b.id, roomId: b.roomId, label: b.label, status: b.status, gender: b.gender }))

    const count = countAvailableBedsForRange(beds, occupied.map(o => ({ bedId: o.bedId, night: o.night })), [], '2026-07-01', '2026-07-02')
    expect(count).toBe(0)
  })
})

describe('DB availability: blackouts', () => {
  it('reduces availability for blacked-out beds', async () => {
    const maleAId = await getBedIdByLabel(db, 'male-dorm', 'A')

    await db.insert(schema.blackouts).values({
      bedId: maleAId,
      startsOn: '2026-07-01',
      endsOn: '2026-07-03',
      createdBy: 'admin',
    })

    const blackoutRows = await db
      .select({ bedId: schema.blackouts.bedId, startsOn: schema.blackouts.startsOn, endsOn: schema.blackouts.endsOn })
      .from(schema.blackouts)

    const bedRows = await db
      .select({ id: schema.beds.id, roomId: schema.beds.roomId, label: schema.beds.label, status: schema.beds.status, gender: schema.rooms.gender })
      .from(schema.beds)
      .innerJoin(schema.rooms, eq(schema.rooms.id, schema.beds.roomId))

    const beds: BedInfo[] = bedRows.map((b) => ({ id: b.id, roomId: b.roomId, label: b.label, status: b.status, gender: b.gender }))
    const blackouts: BlackoutPeriod[] = blackoutRows

    const count = countAvailableBedsForRange(beds, [], blackouts, '2026-07-01', '2026-07-04')
    expect(count).toBe(7) // 8 - 1 blackout
  })
})

describe('DB: UNIQUE(bed_id, night) constraint prevents double-booking', () => {
  it('throws on duplicate bed+night insert', async () => {
    const maleAId = await getBedIdByLabel(db, 'male-dorm', 'A')
    const guest1 = await seedGuest(db, { email: 'g1@test.com', gender: 'male' })
    const guest2 = await seedGuest(db, { email: 'g2@test.com', gender: 'male' })

    const [r1] = await db.insert(schema.reservations).values({
      code: 'R1', guestId: guest1.id, checkIn: '2026-07-01', checkOut: '2026-07-02',
      totalThb: 350, depositThb: 105, status: 'pending',
    }).returning()

    const [r2] = await db.insert(schema.reservations).values({
      code: 'R2', guestId: guest2.id, checkIn: '2026-07-01', checkOut: '2026-07-02',
      totalThb: 350, depositThb: 105, status: 'pending',
    }).returning()

    // First insert succeeds
    await db.insert(schema.reservationBeds).values({ reservationId: r1!.id, bedId: maleAId, night: '2026-07-01' })

    // Second insert on same bed+night must throw
    await expect(
      db.insert(schema.reservationBeds).values({ reservationId: r2!.id, bedId: maleAId, night: '2026-07-01' }),
    ).rejects.toThrow()
  })
})

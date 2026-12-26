import { parseMonth, rangeForMonth } from '@/lib/month-range'
import { bangkokDate } from '@/lib/stay-window'
import type { Metadata } from 'next'
import { getDb } from '@/lib/db'
import { reservations, guests, reservationBeds, beds, rooms, blackouts } from '@db/schema'
import { eq, and, gte, lte, inArray } from 'drizzle-orm'
import { CalendarGrid } from '@/components/admin/CalendarGrid'

export const metadata: Metadata = { title: 'Calendar' }

export default async function AdminCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>
}) {
  const { year, month } = parseMonth((await searchParams).month, bangkokDate())
  const db = getDb()
  // Load exactly the month on screen, so an empty cell always means free.
  const { start: rangeStart, end: rangeEnd } = rangeForMonth(year, month)

  const [bedRows, resRows, blackoutRows] = await Promise.all([
    db
      .select({
        id: beds.id,
        label: beds.label,
        roomCode: rooms.code,
      })
      .from(beds)
      .innerJoin(rooms, eq(rooms.id, beds.roomId))
      .orderBy(rooms.id, beds.label),

    db
      .select({
        bedId: reservationBeds.bedId,
        bedLabel: beds.label,
        roomCode: rooms.code,
        code: reservations.code,
        status: reservations.status,
        guestName: guests.fullName,
        checkIn: reservations.checkIn,
        checkOut: reservations.checkOut,
      })
      .from(reservationBeds)
      .innerJoin(reservations, eq(reservations.id, reservationBeds.reservationId))
      .innerJoin(guests, eq(guests.id, reservations.guestId))
      .innerJoin(beds, eq(beds.id, reservationBeds.bedId))
      .innerJoin(rooms, eq(rooms.id, beds.roomId))
      .where(
        and(
          gte(reservationBeds.night, rangeStart),
          lte(reservationBeds.night, rangeEnd),
          inArray(reservations.status, ['pending', 'pending_owner_approval', 'confirmed', 'checkedin']),
        ),
      ),

    db
      .select({
        id: blackouts.id,
        bedId: blackouts.bedId,
        bedLabel: beds.label,
        roomCode: rooms.code,
        startsOn: blackouts.startsOn,
        endsOn: blackouts.endsOn,
        reason: blackouts.reason,
      })
      .from(blackouts)
      .innerJoin(beds, eq(beds.id, blackouts.bedId))
      .innerJoin(rooms, eq(rooms.id, beds.roomId))
      .where(
        and(gte(blackouts.endsOn, rangeStart), lte(blackouts.startsOn, rangeEnd)),
      ),
  ])

  return (
    <div className="space-y-6 max-w-full">
      <h1 className="font-display text-2xl text-brown">Calendar</h1>
      <CalendarGrid
        year={year}
        month={month}
        beds={bedRows}
        reservations={resRows}
        blackouts={blackoutRows}
      />
    </div>
  )
}

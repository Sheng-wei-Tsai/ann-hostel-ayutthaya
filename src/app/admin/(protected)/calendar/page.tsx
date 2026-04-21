import type { Metadata } from 'next'
import { getDb } from '@/lib/db'
import { reservations, guests, reservationBeds, beds, rooms, blackouts } from '@db/schema'
import { eq, and, gte, lte, inArray } from 'drizzle-orm'
import { CalendarGrid } from '@/components/admin/CalendarGrid'

export const metadata: Metadata = { title: 'Calendar' }

function rangeForMonth(year: number, month: number): { start: string; end: string } {
  const start = `${year}-${String(month + 1).padStart(2, '0')}-01`
  const lastDay = new Date(year, month + 1, 0).getDate()
  const end = `${year}-${String(month + 1).padStart(2, '0')}-${lastDay}`
  return { start, end }
}

function todayBangkok(): { year: number; month: number } {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
  return {
    year: parseInt(today.slice(0, 4), 10),
    month: parseInt(today.slice(5, 7), 10) - 1,
  }
}

export default async function AdminCalendarPage() {
  const { year, month } = todayBangkok()
  const db = getDb()
  // Fetch 3 months of data so the client component can navigate
  const { start: rangeStart } = rangeForMonth(year, month - 1)
  const { end: rangeEnd } = rangeForMonth(year, month + 1)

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
          inArray(reservations.status, ['pending', 'confirmed', 'checkedin']),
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
        beds={bedRows}
        reservations={resRows}
        blackouts={blackoutRows}
      />
    </div>
  )
}

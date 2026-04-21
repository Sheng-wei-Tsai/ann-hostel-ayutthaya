import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { reservationBeds, beds, rooms, blackouts, reservations } from '@db/schema'
import { and, gte, lte, inArray, eq } from 'drizzle-orm'
import { buildAvailabilityGrid } from '@/lib/availability'
import { logger } from '@/lib/logger'
import type { BedInfo, OccupiedNight, BlackoutPeriod } from '@/lib/availability'

// Snapshot route — returns current availability as JSON
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')

  if (!from || !to || from >= to) {
    return NextResponse.json(
      { error: 'from and to query params required; to must be after from' },
      { status: 400 }
    )
  }

  // Validate date range ≤ 30 days
  const fromDate = new Date(`${from}T00:00:00`)
  const toDate = new Date(`${to}T00:00:00`)
  const daysDiff = (toDate.getTime() - fromDate.getTime()) / 86_400_000
  if (daysDiff > 30 || daysDiff <= 0) {
    return NextResponse.json(
      { error: 'Date range must be between 1 and 30 days' },
      { status: 400 }
    )
  }

  const t0 = Date.now()

  try {
    const db = getDb()

    // Fetch all beds joined with room gender
    const bedRows = await db
      .select({
        id: beds.id,
        roomId: beds.roomId,
        label: beds.label,
        status: beds.status,
        gender: rooms.gender,
      })
      .from(beds)
      .innerJoin(rooms, eq(beds.roomId, rooms.id))

    const bedInfos: BedInfo[] = bedRows.map((b) => ({
      id: b.id,
      roomId: b.roomId,
      label: b.label,
      gender: b.gender,
      status: b.status,
    }))

    const bedIds = bedRows.map((b) => b.id)

    // Fetch occupied nights in range (confirmed + checked-in reservations)
    const occupiedRows = await db
      .select({ bedId: reservationBeds.bedId, night: reservationBeds.night })
      .from(reservationBeds)
      .innerJoin(reservations, eq(reservationBeds.reservationId, reservations.id))
      .where(
        and(
          inArray(reservationBeds.bedId, bedIds),
          gte(reservationBeds.night, from),
          lte(reservationBeds.night, to),
          inArray(reservations.status, ['confirmed', 'checkedin'])
        )
      )

    const occupied: OccupiedNight[] = occupiedRows.map((r) => ({
      bedId: r.bedId,
      night: r.night,
    }))

    // Fetch active blackouts overlapping the range
    const blackoutRows = await db
      .select()
      .from(blackouts)
      .where(
        and(
          inArray(blackouts.bedId, bedIds),
          lte(blackouts.startsOn, to),
          gte(blackouts.endsOn, from)
        )
      )

    const blackoutPeriods: BlackoutPeriod[] = blackoutRows.map((b) => ({
      bedId: b.bedId,
      startsOn: b.startsOn,
      endsOn: b.endsOn,
    }))

    const grid = buildAvailabilityGrid(bedInfos, occupied, blackoutPeriods, from, to)

    logger.debug('availability.snapshot', { from, to, duration_ms: Date.now() - t0 })

    return NextResponse.json({ grid, from, to, ts: Date.now() })
  } catch (err) {
    logger.error('availability.snapshot_failed', { from, to, error: String(err) })
    return NextResponse.json({ error: 'Failed to fetch availability' }, { status: 500 })
  }
}

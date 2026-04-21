import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { reservations, guests } from '@db/schema'
import { eq } from 'drizzle-orm'
import { generateBookingIcs } from '@/lib/calendar'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params

  try {
    const db = getDb()

    const [row] = await db
      .select({ reservation: reservations, guest: guests })
      .from(reservations)
      .innerJoin(guests, eq(reservations.guestId, guests.id))
      .where(eq(reservations.code, code))
      .limit(1)

    if (!row) {
      logger.warn('calendar.booking.not_found', { code })
      return new NextResponse('Reservation not found', { status: 404 })
    }

    const { reservation, guest } = row
    const ics = generateBookingIcs({
      checkIn: reservation.checkIn,
      checkOut: reservation.checkOut,
      code,
      guestName: guest.fullName,
      locale: reservation.locale,
    })

    logger.info('calendar.booking.downloaded', { code })
    return new NextResponse(ics, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="unit2-booking-${code}.ics"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (err) {
    logger.error('calendar.booking.error', { code, error: String(err) })
    return new NextResponse('Internal error', { status: 500 })
  }
}

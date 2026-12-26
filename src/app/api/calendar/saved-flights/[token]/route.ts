// Webcal subscription feed for a guest's saved flights.
// URL: webcal://{site-host}/api/calendar/saved-flights/{token}
// iOS Calendar, macOS Calendar, and Google Calendar (add by URL) poll this.
// Token is per-guest, high-entropy, stored in guestAccounts.calendarToken.

import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { guestAccounts, savedFlights } from '@db/schema'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

function toIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  )
}

function escapeIcsValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
}

const AIRPORT_NAMES: Record<string, string> = {
  BKK: 'Suvarnabhumi (BKK)',
  DMK: 'Don Mueang (DMK)',
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params
  if (!token || token.length < 20) {
    logger.warn('calendar.saved_flights.invalid_token', { tokenLength: token?.length ?? 0 })
    return new NextResponse('Not Found', { status: 404 })
  }

  try {
    const db = getDb()

    const [account] = await db
      .select({ id: guestAccounts.id })
      .from(guestAccounts)
      .where(eq(guestAccounts.calendarToken, token))
      .limit(1)

    if (!account) {
      logger.warn('calendar.saved_flights.token_not_found')
      return new NextResponse('Not Found', { status: 404 })
    }

    const flights = await db
      .select()
      .from(savedFlights)
      .where(eq(savedFlights.accountId, account.id))

    logger.info('calendar.saved_flights.served', { accountId: account.id, count: flights.length })

    const now = toIcsUtc(new Date())
    const events: string[] = []

    for (const flight of flights) {
      const airportLabel = AIRPORT_NAMES[flight.arrivalAirport] ?? flight.arrivalAirport
      const departureCity = flight.departureCity ?? 'Unknown'

      let dtStart: string
      let dtEnd: string

      if (flight.scheduledArrival) {
        const arrival = new Date(flight.scheduledArrival)
        dtStart = toIcsUtc(arrival)
        dtEnd = toIcsUtc(new Date(arrival.getTime() + 60 * 60 * 1000))
      } else {
        // Fall back to noon ICT on arrivalDate if no exact time stored
        const parts = flight.arrivalDate.split('-').map(Number)
        const year = parts[0] ?? 2026
        const month = parts[1] ?? 1
        const day = parts[2] ?? 1
        const noon = new Date(Date.UTC(year, month - 1, day, 5, 0, 0))  // 12:00 ICT = 05:00 UTC
        dtStart = toIcsUtc(noon)
        dtEnd = toIcsUtc(new Date(noon.getTime() + 60 * 60 * 1000))
      }

      events.push(
        [
          'BEGIN:VEVENT',
          `UID:saved-flight-${flight.id}-${flight.flightNumber}@unit2.hostel`,
          `DTSTAMP:${now}`,
          `DTSTART:${dtStart}`,
          `DTEND:${dtEnd}`,
          `SUMMARY:${escapeIcsValue(`Flight ${flight.flightNumber} → ${airportLabel}`)}`,
          `LOCATION:${escapeIcsValue(airportLabel)}`,
          `DESCRIPTION:${escapeIcsValue(`Flight: ${flight.flightNumber}\\nFrom: ${departureCity}\\nArriving: ${airportLabel}${flight.notes ? `\\nNote: ${flight.notes}` : ''}`)}`,
          'END:VEVENT',
        ].join('\n'),
      )
    }

    const cal = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//UNIT 2 Hostel//Saved Flights//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:My Flights — UNIT 2 Hostel',
      'X-WR-TIMEZONE:Asia/Bangkok',
      ...events,
      'END:VCALENDAR',
    ].join('\n')

    return new NextResponse(cal, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="my-flights.ics"',
        'Cache-Control': 'no-cache, max-age=0',
      },
    })
  } catch (err) {
    logger.error('calendar.saved_flights.error', { error: String(err) })
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}

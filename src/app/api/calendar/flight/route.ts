import { NextRequest, NextResponse } from 'next/server'
import { generateFlightIcs } from '@/lib/calendar'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl
  const flight = searchParams.get('flight')
  const airport = searchParams.get('airport')
  const arrival = searchParams.get('arrival')
  const from = searchParams.get('from') ?? 'Unknown'

  if (!flight || !airport || !arrival) {
    return new NextResponse('Missing required params: flight, airport, arrival', { status: 400 })
  }

  const scheduledArrival = new Date(arrival)
  if (isNaN(scheduledArrival.getTime())) {
    return new NextResponse('Invalid arrival datetime', { status: 400 })
  }

  try {
    const ics = generateFlightIcs({
      flightNumber: flight,
      departureCity: from,
      arrivalAirport: airport,
      scheduledArrival,
    })

    logger.info('calendar.flight.downloaded', { flight, airport })
    return new NextResponse(ics, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="flight-${flight}.ics"`,
        'Cache-Control': 'public, max-age=3600',
      },
    })
  } catch (err) {
    logger.error('calendar.flight.error', { flight, error: String(err) })
    return new NextResponse('Internal error', { status: 500 })
  }
}

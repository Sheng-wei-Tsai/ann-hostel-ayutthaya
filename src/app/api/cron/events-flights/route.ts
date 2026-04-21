// Events & Flights cron — runs every 6 hours (vercel.ts).
// Events: upserts up to 10 upcoming Bangkok-area events from Ticketmaster.
// Local events: upserts Thai events from Eventpop (if EVENTPOP_API_KEY is set).
// Flights: refreshes OpenSky historical arrivals for DMK and BKK.
// Scheduled flights: upserts forward-looking arrivals from AviationStack (if key set).
// Falls back gracefully — errors in one section do not abort the other.

import { NextRequest, NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { cachedEvents, cachedFlights, curatedEvents, scheduledFlights } from '@db/schema'
import { fetchTicketmasterEvents } from '@/lib/ticketmaster'
import { fetchArrivals, AIRPORTS } from '@/lib/opensky'
import { fetchEventpopEvents } from '@/lib/eventpop'
import { fetchScheduledArrivals } from '@/lib/aviation'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  // Verify Vercel cron secret
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const results = { eventsUpserted: 0, localEventsUpserted: 0, flightsRefreshed: 0, scheduledFlightsUpserted: 0, errors: [] as string[] }

  // ── Events ──────────────────────────────────────────────────────────────────
  try {
    const events = await fetchTicketmasterEvents()
    if (events.length > 0) {
      await db
        .insert(cachedEvents)
        .values(
          events.map((e) => ({
            externalId: e.externalId,
            title: e.title,
            venue: e.venue,
            city: e.city,
            eventDate: e.eventDate,
            imageUrl: e.imageUrl,
            ticketUrl: e.ticketUrl,
            priceMin: e.priceMin,
            genre: e.genre,
            fetchedAt: e.fetchedAt,
            expiresAt: e.expiresAt,
          })),
        )
        .onConflictDoUpdate({
          target: cachedEvents.externalId,
          set: {
            title: sql`excluded.title`,
            venue: sql`excluded.venue`,
            city: sql`excluded.city`,
            eventDate: sql`excluded.event_date`,
            imageUrl: sql`excluded.image_url`,
            ticketUrl: sql`excluded.ticket_url`,
            priceMin: sql`excluded.price_min_thb`,
            genre: sql`excluded.genre`,
            fetchedAt: sql`excluded.fetched_at`,
            expiresAt: sql`excluded.expires_at`,
          },
        })
      results.eventsUpserted = events.length
      logger.info('cron.events_flights.events_ok', { count: events.length })
    }
  } catch (err) {
    const msg = `events: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events_flights.events_failed', { error: msg })
  }

  // ── Eventpop (Thai local events) ─────────────────────────────────────────────
  try {
    const localEvents = await fetchEventpopEvents()
    if (localEvents && localEvents.length > 0) {
      await db
        .insert(curatedEvents)
        .values(
          localEvents.map(({ externalId, data }) => ({
            ...data,
            source: 'eventpop' as const,
            externalId,
          })),
        )
        .onConflictDoUpdate({
          target: curatedEvents.externalId,
          set: {
            titleEn: sql`excluded.title_en`,
            descriptionEn: sql`excluded.description_en`,
            venue: sql`excluded.venue`,
            city: sql`excluded.city`,
            eventDate: sql`excluded.event_date`,
            endDate: sql`excluded.end_date`,
            imageUrl: sql`excluded.image_url`,
            ticketUrl: sql`excluded.ticket_url`,
            priceMin: sql`excluded.price_min_thb`,
            category: sql`excluded.category`,
            updatedAt: sql`now()`,
          },
        })
      results.localEventsUpserted = localEvents.length
      logger.info('cron.events_flights.eventpop_ok', { count: localEvents.length })
    }
  } catch (err) {
    const msg = `eventpop: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events_flights.eventpop_failed', { error: msg })
  }

  // ── Flights ─────────────────────────────────────────────────────────────────
  for (const { airportCode, airportIcao } of AIRPORTS) {
    try {
      const flights = await fetchArrivals(airportCode, airportIcao)
      if (flights.length > 0) {
        // Replace all rows for this airport with fresh data
        await db.transaction(async (tx) => {
          await tx
            .delete(cachedFlights)
            .where(sql`airport_code = ${airportCode}`)

          await tx.insert(cachedFlights).values(
            flights.map((f) => ({
              airportCode: f.airportCode,
              airportIcao: f.airportIcao,
              callsign: f.callsign,
              originCountry: f.originCountry,
              departureIcao: f.departureIcao,
              departureCity: f.departureCity,
              scheduledArrival: f.scheduledArrival,
              fetchedAt: f.fetchedAt,
              expiresAt: f.expiresAt,
            })),
          )
        })
        results.flightsRefreshed += flights.length
        logger.info('cron.events_flights.flights_ok', { airportCode, count: flights.length })
      }
    } catch (err) {
      const msg = `flights(${airportCode}): ${String(err)}`
      results.errors.push(msg)
      logger.error('cron.events_flights.flights_failed', { airportCode, error: String(err) })
    }
  }

  // ── Scheduled Flights (AviationStack — forward-looking) ─────────────────────
  for (const airport of ['BKK', 'DMK'] as const) {
    try {
      const flights = await fetchScheduledArrivals(airport)
      if (flights && flights.length > 0) {
        // Delete expired rows first
        await db
          .delete(scheduledFlights)
          .where(sql`expires_at < now()`)

        await db
          .insert(scheduledFlights)
          .values(
            flights.map(({ data, fetchedAt, expiresAt }) => ({
              ...data,
              fetchedAt,
              expiresAt,
            })),
          )
          .onConflictDoUpdate({
            target: [scheduledFlights.flightNumber, scheduledFlights.scheduledArrival],
            set: {
              status: sql`excluded.status`,
              airlineName: sql`excluded.airline_name`,
              departureCity: sql`excluded.departure_city`,
              fetchedAt: sql`excluded.fetched_at`,
              expiresAt: sql`excluded.expires_at`,
            },
          })

        results.scheduledFlightsUpserted += flights.length
        logger.info('cron.events_flights.scheduled_ok', { airport, count: flights.length })
      }
    } catch (err) {
      const msg = `scheduled(${airport}): ${String(err)}`
      results.errors.push(msg)
      logger.error('cron.events_flights.scheduled_failed', { airport, error: String(err) })
    }
  }

  const status = results.errors.length === 0 ? 200 : 207
  return NextResponse.json({ ok: results.errors.length === 0, ...results }, { status })
}

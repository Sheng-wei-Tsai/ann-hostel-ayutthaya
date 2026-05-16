// Events & Flights cron — runs every 6 hours (vercel.ts).
// Events: Ticketmaster (international), PredictHQ (global-TH), Bandsintown (concerts),
//         AllEvents.in (Bangkok), Eventpop (Thai platform).
// Images: Wikimedia Commons fallback for events with no source image.
// Flights: OpenSky historical + AeroDataBox (primary) / AviationStack (fallback) forward-looking.
// Falls back gracefully — errors in one section do not abort the others.

import { NextRequest, NextResponse } from 'next/server'
import { sql, isNull } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { cachedEvents, cachedFlights, curatedEvents, scheduledFlights } from '@db/schema'
import { fetchTicketmasterEvents } from '@/lib/ticketmaster'
import { fetchArrivals, AIRPORTS } from '@/lib/opensky'
import { fetchEventpopEvents } from '@/lib/eventpop'
import { fetchScheduledArrivals } from '@/lib/aviation'
import { fetchAerodataboxArrivals } from '@/lib/aerodatabox'
import { fetchPredictHqEvents } from '@/lib/predicthq'
import { fetchAllEventsEvents } from '@/lib/allevents'
import { fetchBandsintownEvents } from '@/lib/bandsintown'
import { fetchWikimediaImage, buildImageQuery } from '@/lib/wikimedia-image'
import { logger } from '@/lib/logger'
import { verifyCronSecret } from '@/lib/cron-auth'

export const dynamic = 'force-dynamic'

// ─── Helper: fill imageUrl for cachedEvents rows that have none ───────────────

async function backfillCachedEventImages(db: ReturnType<typeof getDb>) {
  const rows = await db
    .select({ id: cachedEvents.id, title: cachedEvents.title, genre: cachedEvents.genre, city: cachedEvents.city })
    .from(cachedEvents)
    .where(isNull(cachedEvents.imageUrl))
    .limit(30)

  for (const row of rows) {
    const query = buildImageQuery(row.title, row.genre, row.city)
    const imageUrl = await fetchWikimediaImage(query)
    if (imageUrl) {
      await db
        .update(cachedEvents)
        .set({ imageUrl })
        .where(sql`id = ${row.id}`)
    }
  }
}

// ─── Helper: fill imageUrl for curatedEvents rows that have none ──────────────

async function backfillCuratedEventImages(db: ReturnType<typeof getDb>) {
  const rows = await db
    .select({ id: curatedEvents.id, titleEn: curatedEvents.titleEn, category: curatedEvents.category, city: curatedEvents.city })
    .from(curatedEvents)
    .where(isNull(curatedEvents.imageUrl))
    .limit(30)

  for (const row of rows) {
    const query = buildImageQuery(row.titleEn, row.category, row.city)
    const imageUrl = await fetchWikimediaImage(query)
    if (imageUrl) {
      await db
        .update(curatedEvents)
        .set({ imageUrl })
        .where(sql`id = ${row.id}`)
    }
  }
}

export async function GET(request: NextRequest) {
  // Verify Vercel cron secret
  const authHeader = request.headers.get('authorization')
  if (!verifyCronSecret(authHeader)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const db = getDb()
  const results = {
    eventsUpserted: 0,
    phqEventsUpserted: 0,
    aeEventsUpserted: 0,
    bitEventsUpserted: 0,
    localEventsUpserted: 0,
    flightsRefreshed: 0,
    scheduledFlightsUpserted: 0,
    imagesBackfilled: 0,
    errors: [] as string[],
  }

  // ── Ticketmaster (international Bangkok events) ───────────────────────────────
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
            imageUrl: sql`COALESCE(excluded.image_url, cached_events.image_url)`,
            ticketUrl: sql`excluded.ticket_url`,
            priceMin: sql`excluded.price_min_thb`,
            genre: sql`excluded.genre`,
            fetchedAt: sql`excluded.fetched_at`,
            expiresAt: sql`excluded.expires_at`,
          },
        })
      results.eventsUpserted = events.length
      logger.info('cron.events.ticketmaster_ok', { count: events.length })
    }
  } catch (err) {
    const msg = `ticketmaster: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.ticketmaster_failed', { error: msg })
  }

  // ── PredictHQ (global Thailand events) ───────────────────────────────────────
  try {
    const events = await fetchPredictHqEvents()
    if (events && events.length > 0) {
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
            imageUrl: sql`COALESCE(excluded.image_url, cached_events.image_url)`,
            ticketUrl: sql`excluded.ticket_url`,
            genre: sql`excluded.genre`,
            fetchedAt: sql`excluded.fetched_at`,
            expiresAt: sql`excluded.expires_at`,
          },
        })
      results.phqEventsUpserted = events.length
      logger.info('cron.events.predicthq_ok', { count: events.length })
    }
  } catch (err) {
    const msg = `predicthq: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.predicthq_failed', { error: msg })
  }

  // ── AllEvents.in (Bangkok city events) ───────────────────────────────────────
  try {
    const events = await fetchAllEventsEvents()
    if (events && events.length > 0) {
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
            imageUrl: sql`COALESCE(excluded.image_url, cached_events.image_url)`,
            ticketUrl: sql`excluded.ticket_url`,
            genre: sql`excluded.genre`,
            fetchedAt: sql`excluded.fetched_at`,
            expiresAt: sql`excluded.expires_at`,
          },
        })
      results.aeEventsUpserted = events.length
      logger.info('cron.events.allevents_ok', { count: events.length })
    }
  } catch (err) {
    const msg = `allevents: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.allevents_failed', { error: msg })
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
            imageUrl: sql`COALESCE(excluded.image_url, curated_events.image_url)`,
            ticketUrl: sql`excluded.ticket_url`,
            priceMin: sql`excluded.price_min_thb`,
            category: sql`excluded.category`,
            updatedAt: sql`now()`,
          },
        })
      results.localEventsUpserted = localEvents.length
      logger.info('cron.events.eventpop_ok', { count: localEvents.length })
    }
  } catch (err) {
    const msg = `eventpop: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.eventpop_failed', { error: msg })
  }

  // ── Bandsintown (concerts & live music in Thailand) ───────────────────────────
  try {
    const events = await fetchBandsintownEvents()
    if (events && events.length > 0) {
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
            imageUrl: sql`COALESCE(excluded.image_url, cached_events.image_url)`,
            ticketUrl: sql`excluded.ticket_url`,
            genre: sql`excluded.genre`,
            fetchedAt: sql`excluded.fetched_at`,
            expiresAt: sql`excluded.expires_at`,
          },
        })
      results.bitEventsUpserted = events.length
      logger.info('cron.events.bandsintown_ok', { count: events.length })
    }
  } catch (err) {
    const msg = `bandsintown: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.bandsintown_failed', { error: msg })
  }

  // ── Wikimedia image backfill ──────────────────────────────────────────────────
  try {
    await backfillCachedEventImages(db)
    await backfillCuratedEventImages(db)
    logger.info('cron.events.wikimedia_backfill_ok')
  } catch (err) {
    const msg = `wikimedia_backfill: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.wikimedia_backfill_failed', { error: msg })
  }

  // ── Flights ─────────────────────────────────────────────────────────────────
  for (const { airportCode, airportIcao } of AIRPORTS) {
    try {
      const flights = await fetchArrivals(airportCode, airportIcao)
      if (flights.length > 0) {
        await db.transaction(async (tx) => {
          await tx.delete(cachedFlights).where(sql`airport_code = ${airportCode}`)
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
        logger.info('cron.events.flights_ok', { airportCode, count: flights.length })
      }
    } catch (err) {
      const msg = `flights(${airportCode}): ${String(err)}`
      results.errors.push(msg)
      logger.error('cron.events.flights_failed', { airportCode, error: String(err) })
    }
  }

  // ── Scheduled Flights — AeroDataBox (primary) then AviationStack (fallback) ───
  await db.delete(scheduledFlights).where(sql`expires_at < now()`)

  for (const airport of ['BKK', 'DMK'] as const) {
    try {
      // Try AeroDataBox first — richer data, 600 calls/mo free
      let flights = await fetchAerodataboxArrivals(airport)

      // Fall back to AviationStack if AeroDataBox key not set or returned nothing
      if (!flights || flights.length === 0) {
        flights = await fetchScheduledArrivals(airport)
      }

      if (flights && flights.length > 0) {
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
        logger.info('cron.events.scheduled_ok', { airport, count: flights.length })
      }
    } catch (err) {
      const msg = `scheduled(${airport}): ${String(err)}`
      results.errors.push(msg)
      logger.error('cron.events.scheduled_failed', { airport, error: String(err) })
    }
  }

  const status = results.errors.length === 0 ? 200 : 207
  return NextResponse.json({ ok: results.errors.length === 0, ...results }, { status })
}

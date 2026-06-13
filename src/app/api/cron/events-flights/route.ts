// Events & Flights cron — runs once daily (vercel.ts).
// Events: Google Events via SerpApi (primary, Thailand-wide), PredictHQ (global-TH),
//         Bandsintown (concerts), Eventpop (Thai platform).
// Images: Wikimedia Commons fallback for events with no source image.
// Flights: OpenSky historical + AeroDataBox (primary) / AviationStack (fallback) forward-looking.
// Falls back gracefully — errors in one section do not abort the others.

import { NextRequest, NextResponse } from 'next/server'
import { sql, isNull, like } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { cachedAttractions, cachedEvents, cachedFlights, curatedEvents, scheduledFlights } from '@db/schema'
import { fetchGoogleEvents } from '@/lib/google-events'
import { fetchArrivals, AIRPORTS } from '@/lib/opensky'
import { fetchEventpopEvents } from '@/lib/eventpop'
import { fetchScheduledArrivals } from '@/lib/aviation'
import { fetchAerodataboxArrivals } from '@/lib/aerodatabox'
import { fetchPredictHqEvents } from '@/lib/predicthq'
import { fetchTatEvents, fetchTatAttractions } from '@/lib/tat'
import { fetchBandsintownEvents } from '@/lib/bandsintown'
import { fetchWikimediaImage, buildImageQuery } from '@/lib/wikimedia-image'
import { logger } from '@/lib/logger'
import { verifyCronSecret } from '@/lib/cron-auth'

export const dynamic = 'force-dynamic'

// ─── Helper: fill imageUrl for cachedEvents rows that have none ───────────────

async function backfillCachedEventImages(db: ReturnType<typeof getDb>) {
  const rows = await db
    .select({ id: cachedEvents.id, title: cachedEvents.title, genre: cachedEvents.genre, city: cachedEvents.city, venue: cachedEvents.venue })
    .from(cachedEvents)
    .where(isNull(cachedEvents.imageUrl))
    .limit(30)

  for (const row of rows) {
    const query = buildImageQuery(row.title, row.genre, row.city, row.venue)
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
    .select({ id: curatedEvents.id, titleEn: curatedEvents.titleEn, category: curatedEvents.category, city: curatedEvents.city, venue: curatedEvents.venue })
    .from(curatedEvents)
    .where(isNull(curatedEvents.imageUrl))
    .limit(30)

  for (const row of rows) {
    const query = buildImageQuery(row.titleEn, row.category, row.city, row.venue)
    const imageUrl = await fetchWikimediaImage(query)
    if (imageUrl) {
      await db
        .update(curatedEvents)
        .set({ imageUrl })
        .where(sql`id = ${row.id}`)
    }
  }
}

// ─── Helper: null out dead Wikimedia images (they rot via renames/deletions) ──
// Source-CDN images are trusted; only the loose Wikimedia backfills re-checked.
// Nulled rows get a fresh backfill next run; cards fall back to local photos.

async function revalidateWikimediaImages(db: ReturnType<typeof getDb>): Promise<number> {
  let invalidated = 0
  const tables = [
    { table: cachedEvents, idCol: cachedEvents.id, urlCol: cachedEvents.imageUrl, name: 'cached_events' },
    { table: curatedEvents, idCol: curatedEvents.id, urlCol: curatedEvents.imageUrl, name: 'curated_events' },
  ] as const

  for (const t of tables) {
    // Google Maps tiles and .html asset pages from older TAT syncs are never
    // valid images.
    await db
      .update(t.table)
      .set({ imageUrl: null })
      .where(like(t.urlCol, '%google.com/maps%'))
    await db
      .update(t.table)
      .set({ imageUrl: null })
      .where(like(t.urlCol, '%.html'))
  }

  for (const t of tables) {
    const rows = await db
      .select({ id: t.idCol, imageUrl: t.urlCol })
      .from(t.table)
      .where(like(t.urlCol, '%wikimedia.org%'))
      .limit(25)

    for (const row of rows) {
      if (!row.imageUrl) continue
      try {
        const res = await fetch(row.imageUrl, { method: 'HEAD', signal: AbortSignal.timeout(5000) })
        if (!res.ok) {
          await db.update(t.table).set({ imageUrl: null }).where(sql`id = ${row.id}`)
          invalidated++
          logger.info('cron.events.image_invalidated', { table: t.name, id: row.id, status: res.status })
        }
      } catch {
        // network hiccup — keep the URL, retry next run
      }
    }
  }
  return invalidated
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
    tatEventsUpserted: 0,
    attractionsUpserted: 0,
    phqEventsUpserted: 0,
    bitEventsUpserted: 0,
    localEventsUpserted: 0,
    flightsRefreshed: 0,
    scheduledFlightsUpserted: 0,
    imagesBackfilled: 0,
    imagesInvalidated: 0,
    errors: [] as string[],
  }

  // ── Google Events via SerpApi (primary — Thailand-wide) ──────────────────────
  try {
    const events = await fetchGoogleEvents()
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
      logger.info('cron.events.google_events_ok', { count: events.length })
    }
  } catch (err) {
    const msg = `google_events: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.google_events_failed', { error: msg })
  }

  // ── TAT Data API (official Thai events, trilingual EN/TH) ───────────────────
  try {
    const tatEvents = await fetchTatEvents()
    if (tatEvents && tatEvents.length > 0) {
      await db
        .insert(curatedEvents)
        .values(
          tatEvents.map(({ externalId, data }) => ({
            ...data,
            source: 'tat' as const,
            externalId,
          })),
        )
        .onConflictDoUpdate({
          target: curatedEvents.externalId,
          set: {
            titleEn: sql`excluded.title_en`,
            titleTh: sql`excluded.title_th`,
            descriptionEn: sql`excluded.description_en`,
            descriptionTh: sql`excluded.description_th`,
            venue: sql`excluded.venue`,
            city: sql`excluded.city`,
            eventDate: sql`excluded.event_date`,
            endDate: sql`excluded.end_date`,
            imageUrl: sql`COALESCE(excluded.image_url, curated_events.image_url)`,
            ticketUrl: sql`excluded.ticket_url`,
            category: sql`excluded.category`,
            updatedAt: sql`now()`,
          },
        })
      results.tatEventsUpserted = tatEvents.length
      logger.info('cron.events.tat_ok', { count: tatEvents.length })
    }
  } catch (err) {
    const msg = `tat_events: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.tat_failed', { error: msg })
  }

  // ── TAT attractions around the hostel (historical buildings, temples) ───────
  try {
    const attractions = await fetchTatAttractions()
    if (attractions && attractions.length > 0) {
      await db
        .insert(cachedAttractions)
        .values(
          attractions.map((a) => ({
            externalId: a.externalId,
            name: a.name,
            introduction: a.introduction,
            category: a.category,
            latitude: a.latitude,
            longitude: a.longitude,
            distanceKm: a.distanceKm,
            imageUrl: a.imageUrl,
            address: a.address,
            province: a.province,
          })),
        )
        .onConflictDoUpdate({
          target: cachedAttractions.externalId,
          set: {
            name: sql`excluded.name`,
            introduction: sql`excluded.introduction`,
            category: sql`excluded.category`,
            latitude: sql`excluded.latitude`,
            longitude: sql`excluded.longitude`,
            distanceKm: sql`excluded.distance_km`,
            // TAT is the sole source for attractions — overwrite unconditionally
            // so rows heal when a bad thumbnail gets filtered to null upstream.
            imageUrl: sql`excluded.image_url`,
            address: sql`excluded.address`,
            province: sql`excluded.province`,
            fetchedAt: sql`now()`,
          },
        })
      results.attractionsUpserted = attractions.length
      logger.info('cron.events.tat_attractions_ok', { count: attractions.length })
    }
  } catch (err) {
    const msg = `tat_attractions: ${String(err)}`
    results.errors.push(msg)
    logger.error('cron.events.tat_attractions_failed', { error: msg })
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

  // ── Wikimedia image hygiene: drop dead URLs, then backfill the gaps ───────────
  try {
    results.imagesInvalidated = await revalidateWikimediaImages(db)
    await backfillCachedEventImages(db)
    await backfillCuratedEventImages(db)
    logger.info('cron.events.wikimedia_backfill_ok', { invalidated: results.imagesInvalidated })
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

  // Sync summary — the one log line to watch. A zero-event run means every
  // source failed or returned nothing (quota, lapsed key, API change) and the
  // page is now serving stale rows; alert on it in Axiom.
  const totalEvents =
    results.eventsUpserted + results.tatEventsUpserted + results.phqEventsUpserted +
    results.bitEventsUpserted + results.localEventsUpserted
  if (totalEvents === 0) {
    logger.error('cron.events.sync_summary_zero_events', { ...results })
  } else {
    logger.info('cron.events.sync_summary', { totalEvents, ...results })
  }

  const status = results.errors.length === 0 ? 200 : 207
  return NextResponse.json({ ok: results.errors.length === 0, ...results }, { status })
}

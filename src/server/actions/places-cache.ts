'use server'
import { sql, eq } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import {
  cachedPlaceDetails,
  cachedPlaceReviews,
  cachedPlacePhotos,
  cachedDistance,
} from '@db/schema'
import {
  getPlaceDetails,
  getPlaceReviews,
  getPlacePhotos,
  searchTextPlace,
  getWalkingDistances,
} from '@/lib/google-places'
import { PLACES } from '@/lib/places'
import { logger } from '@/lib/logger'

const TTL_MS = 24 * 60 * 60 * 1000 // 24 hours

function expiresAt() {
  return new Date(Date.now() + TTL_MS)
}

// ─── Hostel Place ────────────────────────────────────────────────────────────

export async function refreshHostelPlace(): Promise<{ ok: boolean; error?: string }> {
  const hostelPlaceId = process.env.GOOGLE_HOSTEL_PLACE_ID
  if (!hostelPlaceId) return { ok: false, error: 'GOOGLE_HOSTEL_PLACE_ID not set' }

  const db = getDb()

  const [details, reviews, photos] = await Promise.all([
    getPlaceDetails(hostelPlaceId),
    getPlaceReviews(hostelPlaceId),
    getPlacePhotos(hostelPlaceId),
  ])

  if (!details) return { ok: false, error: 'getPlaceDetails returned null' }

  await db
    .insert(cachedPlaceDetails)
    .values({
      placeId: hostelPlaceId,
      localId: 'hostel',
      displayName: details.displayName?.text ?? '',
      formattedAddress: details.formattedAddress ?? '',
      lat: details.location?.latitude,
      lng: details.location?.longitude,
      rating: details.rating,
      userRatingCount: details.userRatingCount,
      weekdayDescriptions: details.regularOpeningHours?.weekdayDescriptions,
      googleMapsUri: details.googleMapsUri,
      websiteUri: details.websiteUri,
      fetchedAt: new Date(),
      expiresAt: expiresAt(),
    })
    .onConflictDoUpdate({
      target: cachedPlaceDetails.placeId,
      set: {
        displayName: sql`excluded.display_name`,
        formattedAddress: sql`excluded.formatted_address`,
        lat: sql`excluded.lat`,
        lng: sql`excluded.lng`,
        rating: sql`excluded.rating`,
        userRatingCount: sql`excluded.user_rating_count`,
        weekdayDescriptions: sql`excluded.weekday_descriptions`,
        googleMapsUri: sql`excluded.google_maps_uri`,
        websiteUri: sql`excluded.website_uri`,
        fetchedAt: sql`excluded.fetched_at`,
        expiresAt: sql`excluded.expires_at`,
      },
    })

  // Upsert reviews — replace existing hostel reviews
  if (reviews.length > 0) {
    await db.delete(cachedPlaceReviews).where(eq(cachedPlaceReviews.placeId, hostelPlaceId))
    await db.insert(cachedPlaceReviews).values(
      reviews.map((r) => ({
        reviewName: r.name,
        placeId: hostelPlaceId,
        authorName: r.authorAttribution.displayName,
        authorPhotoUri: r.authorAttribution.photoUri,
        rating: r.rating,
        textContent: r.text?.text ?? r.originalText?.text ?? '',
        languageCode: r.text?.languageCode ?? 'en',
        publishTime: r.publishTime ? new Date(r.publishTime) : null,
        relativeTime: r.relativePublishTimeDescription,
        fetchedAt: new Date(),
      })),
    )
  }

  // Upsert photos
  if (photos.length > 0) {
    await db.delete(cachedPlacePhotos).where(eq(cachedPlacePhotos.placeId, hostelPlaceId))
    await db.insert(cachedPlacePhotos).values(
      photos.map((p, i) => ({
        placeId: hostelPlaceId,
        photoName: p.name,
        widthPx: p.widthPx,
        heightPx: p.heightPx,
        attributions: p.authorAttributions ?? [],
        position: i,
        fetchedAt: new Date(),
      })),
    )
  }

  logger.info('places-cache.hostel_ok', { reviews: reviews.length, photos: photos.length })
  return { ok: true }
}

// ─── Attraction Places ────────────────────────────────────────────────────────

export async function refreshAttractionPlaces(): Promise<{ ok: boolean; refreshed: number; errors: string[] }> {
  const db = getDb()
  const errors: string[] = []
  let refreshed = 0

  for (const place of PLACES) {
    try {
      // Check if we already have a cached row for this local id
      const [existing] = await db
        .select({ placeId: cachedPlaceDetails.placeId, expiresAt: cachedPlaceDetails.expiresAt })
        .from(cachedPlaceDetails)
        .where(eq(cachedPlaceDetails.localId, place.id))
        .limit(1)

      let googlePlaceId: string

      if (existing && existing.expiresAt > new Date()) {
        // Fresh — skip API call but still update photos if needed
        googlePlaceId = existing.placeId
      } else if (existing) {
        // Stale — refresh details
        googlePlaceId = existing.placeId
        const details = await getPlaceDetails(googlePlaceId)
        if (details) {
          await db
            .insert(cachedPlaceDetails)
            .values({
              placeId: googlePlaceId,
              localId: place.id,
              displayName: details.displayName?.text ?? place.nameEn,
              formattedAddress: details.formattedAddress ?? '',
              lat: details.location?.latitude ?? place.lat,
              lng: details.location?.longitude ?? place.lng,
              rating: details.rating,
              userRatingCount: details.userRatingCount,
              weekdayDescriptions: details.regularOpeningHours?.weekdayDescriptions,
              googleMapsUri: details.googleMapsUri,
              websiteUri: details.websiteUri,
              fetchedAt: new Date(),
              expiresAt: expiresAt(),
            })
            .onConflictDoUpdate({
              target: cachedPlaceDetails.placeId,
              set: {
                displayName: sql`excluded.display_name`,
                formattedAddress: sql`excluded.formatted_address`,
                lat: sql`excluded.lat`,
                lng: sql`excluded.lng`,
                rating: sql`excluded.rating`,
                userRatingCount: sql`excluded.user_rating_count`,
                weekdayDescriptions: sql`excluded.weekday_descriptions`,
                googleMapsUri: sql`excluded.google_maps_uri`,
                fetchedAt: sql`excluded.fetched_at`,
                expiresAt: sql`excluded.expires_at`,
              },
            })
        }
      } else {
        // No cached entry — Text Search to resolve Google Place ID
        const found = await searchTextPlace(`${place.nameEn} ${place.id.includes('floating') ? 'Ayutthaya' : 'Ayutthaya Thailand'}`)
        if (!found) {
          errors.push(`text-search-miss: ${place.id}`)
          continue
        }
        googlePlaceId = found.placeId

        const details = await getPlaceDetails(googlePlaceId)
        await db
          .insert(cachedPlaceDetails)
          .values({
            placeId: googlePlaceId,
            localId: place.id,
            displayName: details?.displayName?.text ?? place.nameEn,
            formattedAddress: details?.formattedAddress ?? '',
            lat: details?.location?.latitude ?? found.location.latitude ?? place.lat,
            lng: details?.location?.longitude ?? found.location.longitude ?? place.lng,
            rating: details?.rating,
            userRatingCount: details?.userRatingCount,
            weekdayDescriptions: details?.regularOpeningHours?.weekdayDescriptions,
            googleMapsUri: details?.googleMapsUri,
            fetchedAt: new Date(),
            expiresAt: expiresAt(),
          })
          .onConflictDoNothing()
      }

      // Upsert top-1 photo for this attraction (avoid burning photo quota)
      const hasPhotos = await db
        .select({ id: cachedPlacePhotos.id })
        .from(cachedPlacePhotos)
        .where(eq(cachedPlacePhotos.placeId, googlePlaceId))
        .limit(1)

      if (hasPhotos.length === 0) {
        const photos = await getPlacePhotos(googlePlaceId)
        if (photos.length > 0) {
          const p = photos[0]!
          await db
            .insert(cachedPlacePhotos)
            .values({
              placeId: googlePlaceId,
              photoName: p.name,
              widthPx: p.widthPx,
              heightPx: p.heightPx,
              attributions: p.authorAttributions ?? [],
              position: 0,
              fetchedAt: new Date(),
            })
            .onConflictDoNothing()
        }
      }

      refreshed++
    } catch (err) {
      errors.push(`${place.id}: ${String(err)}`)
      logger.error('places-cache.attraction_failed', { placeId: place.id, error: String(err) })
    }
  }

  logger.info('places-cache.attractions_ok', { refreshed, errors: errors.length })
  return { ok: errors.length === 0, refreshed, errors }
}

// ─── Walking Distances ───────────────────────────────────────────────────────

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.asin(Math.sqrt(a))
}

export async function refreshDistanceMatrix(): Promise<{ ok: boolean; updated: number; error?: string }> {
  const db = getDb()

  const hostelPlaceId = process.env.GOOGLE_HOSTEL_PLACE_ID
  if (!hostelPlaceId) return { ok: false, updated: 0, error: 'GOOGLE_HOSTEL_PLACE_ID not set' }

  const [hostel] = await db
    .select({ lat: cachedPlaceDetails.lat, lng: cachedPlaceDetails.lng })
    .from(cachedPlaceDetails)
    .where(eq(cachedPlaceDetails.placeId, hostelPlaceId))
    .limit(1)

  if (!hostel?.lat || !hostel?.lng) {
    return { ok: false, updated: 0, error: 'hostel coordinates not in cache — run refreshHostelPlace first' }
  }

  // Try Distance Matrix API first; fall back to Haversine straight-line distance
  // (Distance Matrix API requires separate billing enablement; Haversine is always available)
  const destinations = PLACES.map((p) => ({ lat: p.lat, lng: p.lng }))
  let apiResults = await getWalkingDistances(hostel.lat, hostel.lng, destinations)

  if (apiResults.length === 0) {
    // Haversine fallback: assume 4.5 km/h walking speed
    apiResults = destinations.map((d, i) => {
      const meters = Math.round(haversineMeters(hostel.lat!, hostel.lng!, d.lat, d.lng))
      return { destIndex: i, walkingMeters: meters, walkingSeconds: Math.round(meters / 1.25) }
    })
  }

  let updated = 0
  for (const result of apiResults) {
    const place = PLACES[result.destIndex]
    if (!place) continue
    await db
      .insert(cachedDistance)
      .values({
        localId: place.id,
        walkingMeters: result.walkingMeters,
        walkingSeconds: result.walkingSeconds,
        fetchedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: cachedDistance.localId,
        set: {
          walkingMeters: sql`excluded.walking_meters`,
          walkingSeconds: sql`excluded.walking_seconds`,
          fetchedAt: sql`excluded.fetched_at`,
        },
      })
    updated++
  }

  logger.info('places-cache.distances_ok', { updated })
  return { ok: true, updated }
}

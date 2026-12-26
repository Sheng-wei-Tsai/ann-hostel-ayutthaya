import { hostel } from '@/lib/hostel'
import 'server-only'

const PLACES_BASE = 'https://places.googleapis.com/v1'
const DISTANCE_BASE = 'https://maps.googleapis.com/maps/api'

function key(): string {
  const k = process.env.GOOGLE_PLACES_API_KEY
  if (!k) throw new Error('GOOGLE_PLACES_API_KEY not set')
  return k
}

// ─── Types ─────────────────────────────────────────────────────────────────

export interface PlacePhoto {
  name: string
  widthPx: number
  heightPx: number
  authorAttributions: Array<{ displayName: string; uri?: string; photoUri?: string }>
}

export interface PlaceDetails {
  placeId: string
  displayName: { text: string; languageCode: string }
  formattedAddress: string
  location: { latitude: number; longitude: number }
  rating?: number
  userRatingCount?: number
  regularOpeningHours?: { weekdayDescriptions: string[] }
  priceLevel?: string
  websiteUri?: string
  googleMapsUri?: string
}

export interface PlaceReview {
  name: string
  relativePublishTimeDescription?: string
  rating: number
  text?: { text: string; languageCode: string }
  originalText?: { text: string; languageCode: string }
  authorAttribution: { displayName: string; photoUri?: string; uri?: string }
  publishTime?: string
}

export interface DistanceResult {
  destIndex: number
  walkingMeters: number
  walkingSeconds: number
}

export interface TextSearchResult {
  placeId: string
  displayName: string
  location: { latitude: number; longitude: number }
}

// ─── Place Details ──────────────────────────────────────────────────────────

export async function getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  const fields = [
    'displayName',
    'formattedAddress',
    'location',
    'rating',
    'userRatingCount',
    'regularOpeningHours',
    'priceLevel',
    'websiteUri',
    'googleMapsUri',
  ].join(',')

  try {
    const res = await fetch(
      `${PLACES_BASE}/places/${placeId}?languageCode=en&key=${key()}`,
      {
        headers: { 'X-Goog-FieldMask': fields },
        cache: 'no-store',
      },
    )
    if (!res.ok) return null
    const data = await res.json()
    return { placeId, ...data } as PlaceDetails
  } catch {
    return null
  }
}

// ─── Reviews ───────────────────────────────────────────────────────────────

export async function getPlaceReviews(placeId: string): Promise<PlaceReview[]> {
  try {
    const res = await fetch(
      `${PLACES_BASE}/places/${placeId}?languageCode=en&key=${key()}`,
      {
        headers: { 'X-Goog-FieldMask': 'reviews' },
        cache: 'no-store',
      },
    )
    if (!res.ok) return []
    const data = await res.json()
    return (data.reviews ?? []) as PlaceReview[]
  } catch {
    return []
  }
}

// ─── Photos ────────────────────────────────────────────────────────────────

export async function getPlacePhotos(placeId: string): Promise<PlacePhoto[]> {
  try {
    const res = await fetch(
      `${PLACES_BASE}/places/${placeId}?key=${key()}`,
      {
        headers: { 'X-Goog-FieldMask': 'photos' },
        cache: 'no-store',
      },
    )
    if (!res.ok) return []
    const data = await res.json()
    return (data.photos ?? []) as PlacePhoto[]
  } catch {
    return []
  }
}

// ─── Text Search ────────────────────────────────────────────────────────────
// Used by cron to resolve Google Place IDs for attractions without a known ID.

export async function searchTextPlace(
  query: string,
  nearLat: number = hostel.latitude,
  nearLng: number = hostel.longitude,
): Promise<TextSearchResult | null> {
  try {
    const res = await fetch(`${PLACES_BASE}/places:searchText?key=${key()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-FieldMask': 'places.id,places.displayName,places.location',
      },
      body: JSON.stringify({
        textQuery: query,
        languageCode: 'en',
        maxResultCount: 1,
        locationBias: {
          circle: {
            center: { latitude: nearLat, longitude: nearLng },
            radius: 50000.0,
          },
        },
      }),
      cache: 'no-store',
    })
    if (!res.ok) return null
    const data = await res.json()
    const place = data.places?.[0]
    if (!place) return null
    return {
      placeId: place.id,
      displayName: place.displayName?.text ?? '',
      location: place.location,
    }
  } catch {
    return null
  }
}

// ─── Distance Matrix ────────────────────────────────────────────────────────
// Returns walking distances from a single origin to multiple destinations.

export async function getWalkingDistances(
  originLat: number,
  originLng: number,
  destinations: Array<{ lat: number; lng: number }>,
): Promise<DistanceResult[]> {
  if (destinations.length === 0) return []
  try {
    const destStr = destinations.map((d) => `${d.lat},${d.lng}`).join('|')
    const res = await fetch(
      `${DISTANCE_BASE}/distancematrix/json` +
        `?origins=${originLat},${originLng}` +
        `&destinations=${encodeURIComponent(destStr)}` +
        `&mode=walking` +
        `&key=${key()}`,
      { cache: 'no-store' },
    )
    if (!res.ok) return []
    const data = await res.json()
    const elements: unknown[] = data.rows?.[0]?.elements ?? []
    return elements.map((el: unknown, i) => {
      const e = el as Record<string, Record<string, number>>
      return {
        destIndex: i,
        walkingMeters: e.distance?.value ?? 0,
        walkingSeconds: e.duration?.value ?? 0,
      }
    })
  } catch {
    return []
  }
}

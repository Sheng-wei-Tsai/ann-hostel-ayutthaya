// Event image resolution — guarantees every event card renders a photo.
// Chain: source image → Wikimedia backfill → local category-toned fallback.
// Fallbacks are existing place photos already served elsewhere on the site.

export type EventImageSource = 'source' | 'wikimedia' | 'fallback'

export interface ResolvedEventImage {
  url: string
  imageSource: EventImageSource
}

const DEFAULT_FALLBACK = '/photos/places/bang-pa-in-royal-palace.webp'

// Keyed by normalized category; genre aliases from cachedEvents map in below.
const CATEGORY_FALLBACKS: Record<string, string> = {
  festival:   '/photos/places/wat-chaiwatthanaram.webp',
  cultural:   '/photos/places/wat-mahathat.webp',
  temple:     '/photos/places/wat-mahathat.webp',
  market:     '/photos/places/ayothaya-floating-market.webp',
  food:       '/photos/places/roti-sai-mai.webp',
  concert:    '/photos/places/bang-lan-night-market.webp',
  music:      '/photos/places/bang-lan-night-market.webp',
  nightlife:  '/photos/places/bang-lan-night-market.webp',
  exhibition: '/photos/places/chao-sam-phraya-museum.webp',
  museum:     '/photos/places/chao-sam-phraya-museum.webp',
  historical: '/photos/places/pom-phet.webp',
}

export function categoryFallbackImage(category: string | null | undefined): string {
  if (!category) return DEFAULT_FALLBACK
  return CATEGORY_FALLBACKS[category.toLowerCase()] ?? DEFAULT_FALLBACK
}

/**
 * Wikimedia thumbnails come from a loose search and rot over time (renames,
 * deletions) — they get HEAD-checked by the cron and nulled when dead.
 * Official source CDNs and local fallback photos are trusted as-is.
 */
export function isRevalidatableImageUrl(url: string | null | undefined): boolean {
  if (!url) return false
  return url.includes('wikimedia.org')
}

export function resolveEventImage({
  sourceUrl,
  wikimediaUrl,
  category,
}: {
  sourceUrl: string | null | undefined
  wikimediaUrl: string | null | undefined
  category: string | null | undefined
}): ResolvedEventImage {
  if (sourceUrl) return { url: sourceUrl, imageSource: 'source' }
  if (wikimediaUrl) return { url: wikimediaUrl, imageSource: 'wikimedia' }
  return { url: categoryFallbackImage(category), imageSource: 'fallback' }
}

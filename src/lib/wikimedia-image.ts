// Wikimedia Commons image search — no API key required.
// Used as image fallback for events that have no photo from their source.
// Results cached by Next.js Data Cache (24h revalidate).

// Search Commons by query string, return best-fit thumbnail URL
export async function fetchWikimediaImage(query: string): Promise<string | null> {
  try {
    const url = new URL('https://commons.wikimedia.org/w/api.php')
    url.searchParams.set('action', 'query')
    url.searchParams.set('format', 'json')
    url.searchParams.set('generator', 'search')
    url.searchParams.set('gsrsearch', query)
    url.searchParams.set('gsrnamespace', '6') // File namespace
    url.searchParams.set('gsrlimit', '1')
    url.searchParams.set('prop', 'imageinfo')
    url.searchParams.set('iiprop', 'url')
    url.searchParams.set('iiurlwidth', '1280')
    url.searchParams.set('origin', '*')

    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
      next: { revalidate: 86400 }, // cache 24h
    })
    if (!res.ok) return null

    const data = await res.json()
    const pages = data?.query?.pages as Record<string, unknown> | undefined
    if (!pages) return null

    const page = Object.values(pages)[0] as Record<string, unknown> | undefined
    const imageinfo = page?.imageinfo as Array<Record<string, unknown>> | undefined
    return (imageinfo?.[0]?.thumburl as string) ?? null
  } catch {
    return null
  }
}

// Fetch the main image from a Wikipedia article (more reliable for known topics)
export async function fetchWikipediaThumbnail(articleTitle: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(articleTitle)}`,
      {
        headers: { Accept: 'application/json' },
        next: { revalidate: 86400 },
      },
    )
    if (!res.ok) return null
    const data = await res.json()
    return (data?.thumbnail?.source as string) ?? null
  } catch {
    return null
  }
}

// Build a good search query for an event.
// Venue-anchored queries hit on-topic Commons photos far more often than the
// generic "<title> <hint> <city>" form — pass venue whenever it is known.
export function buildImageQuery(
  title: string,
  category: string | null,
  city: string,
  venue?: string | null,
): string {
  if (venue) return `${title} ${venue}`

  const categoryHints: Record<string, string> = {
    festival: 'festival Thailand',
    market: 'market Thailand',
    cultural: 'ceremony Thailand',
    concert: 'concert Bangkok',
    food: 'Thai food market',
    sports: 'sports Thailand',
  }
  const hint = category ? (categoryHints[category] ?? 'Thailand') : 'Thailand'
  return `${title} ${hint} ${city}`
}

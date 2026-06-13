import type { CachedEvent, CuratedEvent } from '@db/schema'
import { categoryFallbackImage } from '@/lib/event-images'

export type UnifiedEvent = {
  id: string
  type: 'local' | 'international'
  title: string
  titleTh?: string | null
  titleZh?: string | null
  venue: string
  city: string
  eventDate: Date
  endDate?: Date | null
  imageUrl: string | null
  ticketUrl?: string | null
  priceMin?: number | null
  category: string | null
  description?: string | null
}

export function fromCurated(e: CuratedEvent): UnifiedEvent {
  return {
    id: `curated-${e.id}`,
    type: 'local',
    title: e.titleEn,
    titleTh: e.titleTh ?? null,
    titleZh: e.titleZh ?? null,
    venue: e.venue,
    city: e.city,
    eventDate: new Date(e.eventDate),
    endDate: e.endDate ? new Date(e.endDate) : null,
    imageUrl: e.imageUrl ?? categoryFallbackImage(e.category),
    ticketUrl: e.ticketUrl ?? null,
    priceMin: e.priceMin ?? null,
    category: e.category,
    description: e.descriptionEn ?? null,
  }
}

export function fromCached(e: CachedEvent): UnifiedEvent {
  return {
    id: `cached-${e.id}`,
    type: 'international',
    title: e.title,
    venue: e.venue,
    city: e.city,
    eventDate: new Date(e.eventDate),
    imageUrl: e.imageUrl ?? categoryFallbackImage(e.genre),
    ticketUrl: e.ticketUrl ?? null,
    priceMin: e.priceMin ?? null,
    category: e.genre,
  }
}

export function getDisplayTitle(event: UnifiedEvent, locale: string): string {
  if (locale === 'th' && event.titleTh) return event.titleTh
  if ((locale === 'zh' || locale === 'zh-TW') && event.titleZh) return event.titleZh
  return event.title
}

export function filterEvents(
  events: UnifiedEvent[],
  query: string,
  category: string | null,
  scope: 'all' | 'local' | 'international',
  locale: string,
): UnifiedEvent[] {
  return events.filter(e => {
    if (scope !== 'all' && e.type !== scope) return false
    if (category && e.category !== category) return false
    if (query.trim()) {
      const q = query.toLowerCase()
      const title = getDisplayTitle(e, locale).toLowerCase()
      const venue = e.venue.toLowerCase()
      const city = e.city.toLowerCase()
      const desc = (e.description ?? '').toLowerCase()
      return title.includes(q) || venue.includes(q) || city.includes(q) || desc.includes(q)
    }
    return true
  })
}

export function groupByMonth(events: UnifiedEvent[]): Array<[string, UnifiedEvent[]]> {
  const map = new Map<string, UnifiedEvent[]>()
  for (const e of events) {
    const key = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Bangkok',
    }).format(new Date(e.eventDate))
    const bucket = map.get(key) ?? []
    bucket.push(e)
    map.set(key, bucket)
  }
  return Array.from(map.entries())
}

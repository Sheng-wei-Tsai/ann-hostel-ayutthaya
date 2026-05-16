'use client'

import { useState, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { Search, LayoutGrid, AlignLeft } from 'lucide-react'
import type { CachedEvent, CuratedEvent } from '@db/schema'
import { fromCurated, fromCached, filterEvents } from '@/lib/event-search'
import { CuratedEventCard } from '@/components/marketing/CuratedEventCard'
import { EventCard } from '@/components/marketing/EventCard'
import { EventTimeline } from '@/components/marketing/EventTimeline'

type Locale = 'en' | 'th' | 'zh' | 'zh-TW'

interface EventsSearchEngineProps {
  events: CachedEvent[]
  curatedEvents: CuratedEvent[]
  locale: Locale
}

const CATEGORIES = ['festival', 'cultural', 'market', 'concert', 'food', 'sports'] as const

export function EventsSearchEngine({ events, curatedEvents, locale }: EventsSearchEngineProps) {
  const t = useTranslations('events')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [scope, setScope] = useState<'all' | 'local' | 'international'>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid')

  const allEvents = useMemo(
    () =>
      [
        ...curatedEvents.map(fromCurated),
        ...events.map(fromCached),
      ].sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime()),
    [events, curatedEvents],
  )

  const filtered = useMemo(
    () => filterEvents(allEvents, query, category, scope, locale),
    [allEvents, query, category, scope, locale],
  )

  const curatedById = useMemo(
    () => new Map(curatedEvents.map(e => [`curated-${e.id}`, e])),
    [curatedEvents],
  )
  const cachedById = useMemo(
    () => new Map(events.map(e => [`cached-${e.id}`, e])),
    [events],
  )

  const isFiltered = !!query || category !== null || scope !== 'all'

  return (
    <div className="space-y-5">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-charcoal/40 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="w-full pl-11 pr-4 py-3 rounded-xl border border-sand bg-cream font-body text-charcoal placeholder:text-charcoal/40 focus:outline-none focus:ring-2 focus:ring-brown/20 focus:border-brown/40 transition-colors"
        />
      </div>

      {/* Filters + view toggle */}
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', 'local', 'international'] as const).map(s => (
            <button
              key={s}
              onClick={() => setScope(s)}
              className={`px-3 py-1.5 rounded-full text-sm font-body transition-colors ${
                scope === s ? 'bg-brown text-cream' : 'bg-sand text-charcoal hover:bg-sand/70'
              }`}
            >
              {s === 'all' && t('filterAll')}
              {s === 'local' && t('filterLocal')}
              {s === 'international' && t('filterInternational')}
            </button>
          ))}

          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(prev => (prev === cat ? null : cat))}
              className={`px-3 py-1.5 rounded-full text-sm font-body capitalize transition-colors ${
                category === cat
                  ? 'bg-terracotta text-cream'
                  : 'bg-cream text-charcoal/60 border border-sand hover:bg-sand/40'
              }`}
            >
              {t(`category.${cat}`)}
            </button>
          ))}
        </div>

        {/* View toggle */}
        <div className="flex gap-0.5 bg-sand rounded-lg p-1 shrink-0">
          <button
            onClick={() => setViewMode('grid')}
            title={t('gridView')}
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'grid' ? 'bg-cream shadow-sm text-brown' : 'text-charcoal/40 hover:text-charcoal'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            title={t('timelineView')}
            className={`p-1.5 rounded-md transition-colors ${
              viewMode === 'timeline' ? 'bg-cream shadow-sm text-brown' : 'text-charcoal/40 hover:text-charcoal'
            }`}
          >
            <AlignLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Result count */}
      {isFiltered && (
        <p className="text-sm font-body text-charcoal/50">
          {filtered.length} {t('searchResults')}
        </p>
      )}

      {/* Results */}
      {filtered.length === 0 ? (
        <p className="py-12 text-center text-charcoal/50 font-body">{t('noEvents')}</p>
      ) : viewMode === 'grid' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(event =>
            event.type === 'local' && curatedById.has(event.id) ? (
              <CuratedEventCard key={event.id} event={curatedById.get(event.id)!} locale={locale} />
            ) : cachedById.has(event.id) ? (
              <EventCard key={event.id} event={cachedById.get(event.id)!} />
            ) : null,
          )}
        </div>
      ) : (
        <EventTimeline events={filtered} locale={locale} />
      )}
    </div>
  )
}

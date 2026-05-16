'use client'

import Image from 'next/image'
import { Landmark } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { groupByMonth, getDisplayTitle, type UnifiedEvent } from '@/lib/event-search'

const CATEGORY_COLOR: Record<string, string> = {
  festival: 'bg-terracotta/80',
  market: 'bg-gold/80',
  concert: 'bg-celadon/80',
  food: 'bg-brown/70',
  cultural: 'bg-brown/80',
  sports: 'bg-charcoal/70',
}

function TimelineItem({ event, locale }: { event: UnifiedEvent; locale: string }) {
  const t = useTranslations('events')
  const title = getDisplayTitle(event, locale)
  const badgeColor = event.category ? (CATEGORY_COLOR[event.category] ?? 'bg-charcoal/70') : 'bg-charcoal/70'

  const d = new Date(event.eventDate)
  const day = new Intl.DateTimeFormat('en-US', { day: '2-digit', timeZone: 'Asia/Bangkok' }).format(d)
  const mon = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'Asia/Bangkok' }).format(d).toUpperCase()

  return (
    <div className="relative flex gap-4 pb-5">
      {/* Date column */}
      <div className="shrink-0 w-12 text-center pt-2">
        <div className="font-display text-xl text-brown leading-none">{day}</div>
        <div className="font-body text-[10px] uppercase tracking-widest text-brown/50 mt-0.5">{mon}</div>
      </div>

      {/* Timeline dot */}
      <div className="absolute left-[2.85rem] top-3 w-2.5 h-2.5 rounded-full bg-brown border-2 border-cream -translate-x-1/2 shrink-0 z-10" />

      {/* Card */}
      <div className="flex-1 bg-cream rounded-xl shadow-card overflow-hidden flex min-w-0">
        {/* Thumbnail */}
        <div className="relative w-24 sm:w-32 shrink-0 bg-sand">
          {event.imageUrl ? (
            <Image src={event.imageUrl} alt={title} fill className="object-cover" sizes="128px" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-charcoal/15">
              <Landmark size={32} strokeWidth={1} aria-hidden="true" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 p-3 min-w-0">
          <div className="flex items-start gap-2 mb-1">
            <h4 className="font-display text-sm text-brown leading-snug line-clamp-2 flex-1">{title}</h4>
            {event.category && (
              <span className={`${badgeColor} text-cream text-[9px] font-body px-1.5 py-0.5 rounded-full capitalize shrink-0`}>
                {event.category}
              </span>
            )}
          </div>

          {event.venue && (
            <p className="text-[11px] font-body text-charcoal/50 line-clamp-1 mb-1.5">
              {event.venue}
              {event.city && event.city !== event.venue ? `, ${event.city}` : ''}
            </p>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-body text-charcoal/35 border border-sand rounded-full px-1.5 py-0.5">
              {event.type === 'local' ? t('filterLocal') : t('filterInternational')}
            </span>
            {event.priceMin != null && (
              <span className="text-[11px] font-body text-charcoal/60">{event.priceMin.toLocaleString()} THB</span>
            )}
            {event.ticketUrl && (
              <a
                href={event.ticketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-body text-terracotta hover:underline ml-auto"
              >
                {t('getTickets')} →
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

interface EventTimelineProps {
  events: UnifiedEvent[]
  locale: string
}

export function EventTimeline({ events, locale }: EventTimelineProps) {
  const groups = groupByMonth(events)

  return (
    <div className="space-y-10">
      {groups.map(([month, monthEvents]) => (
        <section key={month}>
          <div className="flex items-center gap-3 mb-6">
            <h3 className="font-display text-xl text-brown shrink-0">{month}</h3>
            <div className="flex-1 h-px bg-sand" />
            <span className="font-body text-xs text-charcoal/40 shrink-0">
              {monthEvents.length} {monthEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          <div className="relative border-l-2 border-sand/70 ml-[2.85rem] pl-7">
            {monthEvents.map(event => (
              <TimelineItem key={event.id} event={event} locale={locale} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

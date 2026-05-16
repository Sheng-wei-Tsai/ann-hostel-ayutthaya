'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Landmark } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useLocale } from 'next-intl'
import type { CachedEvent } from '@db/schema'

interface EventCardProps {
  event: CachedEvent
}

function parseEventDate(date: Date | string) {
  const d = new Date(date)
  const opts = { timeZone: 'Asia/Bangkok' } as const
  const day = new Intl.DateTimeFormat('en-US', { day: '2-digit', ...opts }).format(d)
  const month = new Intl.DateTimeFormat('en-US', { month: 'short', ...opts }).format(d).toUpperCase()
  const year = new Intl.DateTimeFormat('en-US', { year: 'numeric', ...opts }).format(d)
  const time = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, ...opts }).format(d)
  return { day, month, year, time }
}

export function EventCard({ event }: EventCardProps) {
  const t = useTranslations('events')
  const locale = useLocale()
  const { day, month, year, time } = parseEventDate(event.eventDate)

  const eventDate = new Date(event.eventDate)
  const isFuture = eventDate > new Date()
  const checkIn = eventDate.toISOString().split('T')[0] ?? ''
  const checkOut = new Date(eventDate.getTime() + 86400000).toISOString().split('T')[0] ?? ''

  return (
    <article className="group bg-cream rounded-xl overflow-hidden shadow-card hover:shadow-float hover:-translate-y-0.5 transition-all duration-base flex flex-col border border-sand/40">
      {/* Image */}
      <div className="relative aspect-[16/9] bg-sand overflow-hidden">
        {event.imageUrl ? (
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover transition-transform duration-slow group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sand via-cream/80 to-sand/60">
            <Landmark size={36} className="text-brown/15" strokeWidth={1} aria-hidden="true" />
          </div>
        )}

        {/* Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/35 via-transparent to-transparent pointer-events-none" />

        {/* Genre badge */}
        {event.genre && (
          <span className="absolute top-3 left-3 bg-charcoal/75 text-cream text-[10px] font-body font-semibold uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur-sm">
            {event.genre}
          </span>
        )}

        {/* Date badge */}
        <div className="absolute top-3 right-3 bg-cream/92 backdrop-blur-sm rounded-xl px-3 py-2 text-center shadow-sm border border-sand/50 min-w-[52px]">
          <div className="font-display text-2xl text-brown leading-none">{day}</div>
          <div className="font-body text-[9px] uppercase tracking-widest text-brown/55 mt-0.5">
            {month} {year}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <p className="text-[11px] font-body font-semibold uppercase tracking-widest text-terracotta mb-2">{time}</p>

        <h3 className="font-display text-lg text-brown mb-1.5 line-clamp-2 leading-snug">{event.title}</h3>

        {event.venue && (
          <p className="text-xs font-body text-charcoal/50 mb-3 line-clamp-1 flex items-center gap-1.5">
            <span className="w-3 h-px bg-gold/50 shrink-0" />
            {event.venue}
          </p>
        )}

        <div className="mt-auto pt-3 border-t border-sand/50 space-y-2.5">
          <div className="flex items-center justify-between">
            {event.priceMin != null ? (
              <span className="text-sm font-body text-charcoal/60">
                {event.priceMin.toLocaleString()} <span className="text-xs">THB</span>
              </span>
            ) : (
              <span />
            )}
            {event.ticketUrl && (
              <a
                href={event.ticketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-body font-semibold text-terracotta hover:text-terracotta/80 transition-colors inline-flex items-center gap-1 group/link"
              >
                {t('getTickets')}
                <span className="transition-transform duration-fast group-hover/link:translate-x-0.5" aria-hidden="true">→</span>
              </a>
            )}
          </div>
          {isFuture && (
            <Link
              href={`/${locale}/book?checkIn=${checkIn}&checkOut=${checkOut}&from=${checkIn}&to=${checkOut}`}
              className="block w-full text-center text-xs font-body font-semibold text-brown bg-sand/40 hover:bg-sand/70 rounded-lg py-2 transition-colors"
            >
              {t('bookStayForEvent')} →
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

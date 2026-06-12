'use client'

import Image from 'next/image'
import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { CuratedEvent } from '@db/schema'

type Locale = 'en' | 'th' | 'zh' | 'zh-TW'

interface CuratedEventCardProps {
  event: CuratedEvent
  locale: Locale
  variant?: 'card' | 'list'
}

const CATEGORY_BADGE_STYLE: Record<string, string> = {
  festival: 'bg-terracotta/85 text-cream',
  market: 'bg-gold/85 text-charcoal',
  concert: 'bg-celadon/90 text-charcoal',
  food: 'bg-brown/80 text-cream',
  cultural: 'bg-brown/90 text-cream',
  sports: 'bg-charcoal/80 text-cream',
}

const CATEGORY_FALLBACK_GRADIENT: Record<string, string> = {
  festival: 'from-terracotta/25 via-gold/10 to-sand/40',
  market: 'from-gold/20 via-sand/30 to-cream/50',
  concert: 'from-celadon/25 via-brown/10 to-sand/30',
  food: 'from-brown/20 via-terracotta/10 to-sand/30',
  cultural: 'from-charcoal/30 via-brown/20 to-sand/30',
  sports: 'from-charcoal/35 via-celadon/15 to-sand/30',
}

function getLocalizedTitle(event: CuratedEvent, locale: Locale): string {
  if (locale === 'th' && event.titleTh) return event.titleTh
  if ((locale === 'zh' || locale === 'zh-TW') && event.titleZh) return event.titleZh
  return event.titleEn
}

function parseDateParts(date: Date | string) {
  const d = new Date(date)
  return {
    day: new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: 'Asia/Bangkok' }).format(d),
    month: new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'Asia/Bangkok' }).format(d).toUpperCase(),
    year: new Intl.DateTimeFormat('en-GB', { year: 'numeric', timeZone: 'Asia/Bangkok' }).format(d),
  }
}

export function CuratedEventCard({ event, locale, variant = 'card' }: CuratedEventCardProps) {
  const t = useTranslations('events')
  const title = getLocalizedTitle(event, locale)
  const { day, month, year } = parseDateParts(event.eventDate)

  if (variant === 'list') {
    const isFutureList = new Date(event.eventDate) > new Date()
    const checkInList = new Date(event.eventDate).toISOString().split('T')[0] ?? ''
    const checkOutList = new Date(new Date(event.eventDate).getTime() + 86400000).toISOString().split('T')[0] ?? ''
    const isFree = event.priceMin == null
    const venueLine = event.venue
      ? `${event.venue}${event.city && event.city !== event.venue ? `, ${event.city}` : ''}`
      : null

    return (
      <article className="group relative py-6 sm:py-7 first:pt-0 last:pb-0">
        <div className="flex items-start gap-4 sm:gap-6">
          {/* Date stamp — kraft paper, hand-stamped feel */}
          <div className="shrink-0 relative">
            <div
              className="relative flex flex-col items-center justify-center w-14 sm:w-16 py-2.5 sm:py-3 border border-gold/40 bg-cream/80 transition-transform duration-base group-hover:rotate-0"
              style={{ transform: 'rotate(-1.5deg)' }}
            >
              {/* Inner double-rule frame */}
              <span aria-hidden className="absolute inset-1 border border-gold/15" />
              <span className="relative font-display text-2xl sm:text-3xl text-brown leading-none tabular-nums">
                {day}
              </span>
              <span className="relative font-mono text-[9px] uppercase tracking-[0.22em] text-brown/70 mt-1">
                {month}
              </span>
              <span className="relative font-mono text-[8px] text-charcoal/35 mt-0.5 tabular-nums">
                {year}
              </span>
            </div>
          </div>

          {/* Content column */}
          <div className="flex-1 min-w-0">
            {/* Top row: title + sentence-case category mark on right */}
            <div className="flex items-baseline justify-between gap-3 sm:gap-4">
              <h3 className="font-display text-xl sm:text-2xl text-brown leading-tight tracking-tight line-clamp-2 min-w-0 text-balance">
                {title}
              </h3>
              {event.category && (
                <span className="shrink-0 inline-flex items-center gap-1.5 font-display italic text-[11px] sm:text-xs text-terracotta/80 lowercase tracking-wide whitespace-nowrap">
                  <span aria-hidden className="inline-block w-1 h-1 rounded-full bg-gold/70" />
                  {event.category}
                </span>
              )}
            </div>

            {/* Venue — sentence case, map glyph, italic refined */}
            {venueLine && (
              <p className="mt-2 sm:mt-2.5 flex items-start gap-1.5 font-body text-xs sm:text-sm text-charcoal/55 leading-snug">
                <MapPin size={12} strokeWidth={1.5} className="text-gold/70 shrink-0 mt-[3px]" aria-hidden />
                <span className="italic line-clamp-1">{venueLine}</span>
              </p>
            )}

            {/* Hairline rule with ornamental kraft dot — separates meta from CTA */}
            <div aria-hidden className="mt-4 mb-3 flex items-center gap-2">
              <span className="h-px flex-1 bg-gold/20" />
              <span className="w-1 h-1 rounded-full bg-gold/40" />
              <span className="h-px flex-1 bg-gold/20" />
            </div>

            {/* Footer: price + CTAs */}
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <span className="flex items-baseline gap-2">
                {isFree ? (
                  <>
                    <span className="font-display text-base sm:text-lg text-gold leading-none">Free</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/35">entry</span>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/35">from</span>
                    <span className="font-display text-base sm:text-lg text-brown leading-none tabular-nums">
                      ฿{event.priceMin!.toLocaleString()}
                    </span>
                  </>
                )}
              </span>

              <div className="flex items-center gap-4 ml-auto">
                {event.ticketUrl && (
                  <a
                    href={event.ticketUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link-sweep text-xs sm:text-sm font-body font-medium text-terracotta"
                  >
                    {t('getTickets')}
                  </a>
                )}
                {isFutureList && (
                  <Link
                    href={`/${locale}/book?from=${checkInList}&to=${checkOutList}`}
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-body font-medium text-brown/75 hover:text-brown transition-colors"
                  >
                    <span>{t('bookStayForEvent')}</span>
                    <span aria-hidden className="transition-transform duration-fast group-hover:translate-x-0.5">→</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </article>
    )
  }

  const badgeStyle = event.category
    ? (CATEGORY_BADGE_STYLE[event.category] ?? 'bg-charcoal/75 text-cream')
    : 'bg-charcoal/75 text-cream'

  const fallbackGradient = event.category
    ? (CATEGORY_FALLBACK_GRADIENT[event.category] ?? 'from-sand/40 to-cream/60')
    : 'from-sand/40 to-cream/60'

  const isFuture = new Date(event.eventDate) > new Date()
  const checkIn = new Date(event.eventDate).toISOString().split('T')[0] ?? ''
  const checkOut = new Date(new Date(event.eventDate).getTime() + 86400000).toISOString().split('T')[0] ?? ''

  return (
    <article className="group bg-cream rounded-xl overflow-hidden shadow-card card-spring border border-sand/40 flex flex-col">
      {/* Image */}
      <div className="relative aspect-[16/9] overflow-hidden">
        {event.imageUrl ? (
          <Image
            src={event.imageUrl}
            alt={title}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover transition-transform duration-base group-hover:scale-105"
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${fallbackGradient}`}>
            <div className="absolute inset-0 flex items-end justify-end p-5 select-none">
              <span className="font-display text-6xl text-brown/10 leading-none">{month}</span>
            </div>
          </div>
        )}

        {/* Bottom gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/35 via-transparent to-transparent" />

        {/* Date stamp — top left */}
        <div className="absolute top-0 left-0">
          <div className="bg-charcoal/80 backdrop-blur-sm px-3.5 pt-3 pb-2.5 text-center min-w-[52px]">
            <span className="font-display text-2xl text-gold leading-none block">{day}</span>
            <span className="eyebrow text-cream/65 block mt-0.5">{month}</span>
          </div>
        </div>

        {/* Category badge — bottom left */}
        {event.category && (
          <span className={`absolute bottom-3 left-3 text-[11px] font-body font-medium px-2.5 py-1 rounded-full capitalize ${badgeStyle}`}>
            {event.category}
          </span>
        )}

        {/* Year — bottom right */}
        <span className="absolute bottom-3 right-3 text-[11px] font-body text-cream/50 bg-charcoal/40 backdrop-blur-sm rounded-full px-2 py-0.5">
          {year}
        </span>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-display text-lg text-brown leading-snug mb-1.5 line-clamp-2">{title}</h3>

        {event.venue && (
          <p className="eyebrow text-charcoal/40 mb-3 line-clamp-1">
            {event.venue}{event.city && event.city !== event.venue ? `, ${event.city}` : ''}
          </p>
        )}

        <div className="mt-auto pt-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-body text-charcoal/60">
              {event.priceMin != null
                ? `฿${event.priceMin.toLocaleString()}`
                : 'Free'
              }
            </span>
            {event.ticketUrl && (
              <a
                href={event.ticketUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-body font-medium text-terracotta hover:underline"
              >
                {t('getTickets')} →
              </a>
            )}
          </div>
          {isFuture && (
            <Link
              href={`/${locale}/book?from=${checkIn}&to=${checkOut}`}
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

import Image from 'next/image'
import type { CuratedEvent } from '@db/schema'

type Locale = 'en' | 'th' | 'zh'

interface CuratedEventCardProps {
  event: CuratedEvent
  locale: Locale
}

const CATEGORY_EMOJI: Record<string, string> = {
  festival: '🎉',
  market: '🛒',
  concert: '🎵',
  food: '🍜',
  cultural: '🏛️',
  sports: '🥊',
}

const CATEGORY_COLOR: Record<string, string> = {
  festival: 'bg-terracotta/80',
  market: 'bg-gold/80',
  concert: 'bg-celadon/80',
  food: 'bg-brown/70',
  cultural: 'bg-brown/80',
  sports: 'bg-charcoal/70',
}

function formatEventDate(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
  }).format(date)
}

function getLocalizedTitle(event: CuratedEvent, locale: Locale): string {
  if (locale === 'th' && event.titleTh) return event.titleTh
  if (locale === 'zh' && event.titleZh) return event.titleZh
  return event.titleEn
}

export function CuratedEventCard({ event, locale }: CuratedEventCardProps) {
  const title = getLocalizedTitle(event, locale)
  const emoji = event.category ? (CATEGORY_EMOJI[event.category] ?? '📅') : '📅'
  const badgeColor = event.category ? (CATEGORY_COLOR[event.category] ?? 'bg-charcoal/70') : 'bg-charcoal/70'

  return (
    <article className="group bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-float transition-shadow duration-base flex flex-col">
      {/* Image */}
      <div className="relative aspect-[16/9] bg-sand overflow-hidden">
        {event.imageUrl ? (
          <Image
            src={event.imageUrl}
            alt={title}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover transition-transform duration-base group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-sand/60">
            <span className="text-5xl" aria-hidden="true">{emoji}</span>
          </div>
        )}
        {event.category && (
          <span className={`absolute top-3 left-3 ${badgeColor} text-cream text-xs font-body px-2 py-1 rounded-full capitalize`}>
            {event.category}
          </span>
        )}
        {/* Thai/Local badge */}
        <span className="absolute top-3 right-3 bg-charcoal/60 text-cream text-xs font-body px-2 py-1 rounded-full">
          Thai / Local
        </span>
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <p className="text-xs font-body text-terracotta mb-1">
          {formatEventDate(event.eventDate)}
        </p>
        <h3 className="font-display text-lg text-brown mb-1 line-clamp-2 leading-snug">
          {title}
        </h3>
        {event.venue && (
          <p className="text-sm text-charcoal/60 mb-1 line-clamp-1">
            {event.venue}
            {event.city && event.city !== event.venue ? `, ${event.city}` : ''}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-3">
          {event.priceMin != null ? (
            <span className="text-sm font-body text-charcoal/70">
              From {event.priceMin.toLocaleString()} THB
            </span>
          ) : (
            <span className="text-sm font-body text-charcoal/40">Free</span>
          )}
          {event.ticketUrl && (
            <a
              href={event.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-body font-medium text-terracotta hover:underline"
            >
              More Info →
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

import Image from 'next/image'
import type { CachedEvent } from '@db/schema'

interface EventCardProps {
  event: CachedEvent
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

export function EventCard({ event }: EventCardProps) {
  return (
    <article className="group bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-float transition-shadow duration-base flex flex-col">
      {/* Image */}
      <div className="relative aspect-[16/9] bg-sand overflow-hidden">
        {event.imageUrl ? (
          <Image
            src={event.imageUrl}
            alt={event.title}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover transition-transform duration-base group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-4xl" aria-hidden="true">🏛️</span>
          </div>
        )}
        {event.genre && (
          <span className="absolute top-3 left-3 bg-brown/80 text-cream text-xs font-body px-2 py-1 rounded-full">
            {event.genre}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-1">
        <p className="text-xs font-body text-terracotta mb-1">
          {formatEventDate(event.eventDate)}
        </p>
        <h3 className="font-display text-lg text-brown mb-1 line-clamp-2 leading-snug">
          {event.title}
        </h3>
        {event.venue && (
          <p className="text-sm text-charcoal/60 mb-3 line-clamp-1">{event.venue}</p>
        )}

        <div className="mt-auto flex items-center justify-between">
          {event.priceMin != null && (
            <span className="text-sm font-body text-charcoal/70">
              From {event.priceMin.toLocaleString()} THB
            </span>
          )}
          <a
            href={event.ticketUrl ?? '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-sm font-body font-medium text-terracotta hover:underline"
          >
            Get Tickets →
          </a>
        </div>
      </div>
    </article>
  )
}

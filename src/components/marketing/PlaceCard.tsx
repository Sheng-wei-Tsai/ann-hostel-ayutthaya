import Image from 'next/image'
import { MapPin, Clock, Bike, Footprints, Ticket } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Place, PlaceCategory } from '@/lib/places'

const CATEGORY_LABELS: Record<PlaceCategory, { en: string; color: string }> = {
  temple:     { en: 'Temple',     color: 'bg-gold/15 text-gold/80' },
  historical: { en: 'Historical', color: 'bg-terracotta/15 text-terracotta/80' },
  market:     { en: 'Market',     color: 'bg-celadon/15 text-celadon/80' },
  food:       { en: 'Food',       color: 'bg-brown/10 text-brown/60' },
  cafe:       { en: 'Café',       color: 'bg-sand/60 text-charcoal/50' },
  viewpoint:  { en: 'Viewpoint',  color: 'bg-gold/10 text-gold/70' },
  experience: { en: 'Experience', color: 'bg-terracotta/10 text-terracotta/60' },
}

interface PlaceCardProps {
  place: Place
  locale: string
  stopNumber?: number
  arrivalTime?: string
  note?: string
  tipLabel?: string
  fromHostelLabel?: string
  entryFreeLabel?: string
  entryFeeLabel?: string
  openLabel?: string
  /** Google Places photo URL (proxy route). Falls back to place.photo when absent. */
  photoOverride?: string
}

export function PlaceCard({
  place,
  locale,
  stopNumber,
  arrivalTime,
  note,
  tipLabel = 'Insider tip',
  fromHostelLabel = '{mins} min walk from UNIT 2',
  entryFreeLabel = 'Free entry',
  entryFeeLabel = 'Entry {fee} THB',
  openLabel = 'Open {hours}',
  photoOverride,
}: PlaceCardProps) {
  const photoSrc = photoOverride ?? place.photo
  const isProxyPhoto = photoSrc.startsWith('/api/')
  const name = locale === 'th' ? place.nameTh : locale === 'zh' || locale === 'zh-TW' ? place.nameZh : place.nameEn
  const blurb = locale === 'th' ? place.blurbTh : locale === 'zh' || locale === 'zh-TW' ? place.blurbZh : place.blurbEn
  const tip = place.tip
    ? (locale === 'th' ? place.tip.th : locale === 'zh' || locale === 'zh-TW' ? place.tip.zh : place.tip.en)
    : null

  const walkLabel = fromHostelLabel.replace('{mins}', String(place.walkMinsFromHostel)).replace('{mode}', 'walk')
  const bikeLabel = `${place.bikeMinsFromHostel} min bike`

  const entryLabel = place.entryFeeThb === 0
    ? entryFreeLabel
    : place.entryFeeThb
      ? entryFeeLabel.replace('{fee}', String(place.entryFeeThb))
      : null

  const categoryMeta = CATEGORY_LABELS[place.category]

  return (
    <div className="group relative flex gap-0 rounded-2xl overflow-hidden bg-cream border border-sand/60 shadow-card hover:shadow-float card-spring">
      {/* Stop number rail */}
      {stopNumber !== undefined && (
        <div className="w-14 shrink-0 flex flex-col items-center pt-6 bg-sand/30 border-r border-sand/60">
          <span className="font-display text-2xl text-brown/40 leading-none tabular-nums">
            {String(stopNumber).padStart(2, '0')}
          </span>
          {arrivalTime && (
            <span className="font-body text-[10px] text-charcoal/35 mt-2 tracking-wide">
              {arrivalTime}
            </span>
          )}
          <div className="flex-1 w-px bg-sand/60 mt-3 mb-0" />
        </div>
      )}

      {/* Content */}
      <div className="flex flex-col sm:flex-row flex-1 min-w-0">
        {/* Image */}
        <div className="relative w-full sm:w-44 md:w-52 h-44 sm:h-auto shrink-0 bg-sand overflow-hidden">
          <Image
            src={photoSrc}
            alt={place.photoAlt}
            fill
            sizes="(max-width: 640px) 100vw, 208px"
            className="object-cover group-hover:scale-[1.03] transition-transform duration-slow"
            unoptimized={isProxyPhoto}
          />
          {/* Category badge */}
          <span className={cn('absolute top-3 left-3 font-body text-[10px] uppercase tracking-widest px-2.5 py-1 rounded-full font-semibold backdrop-blur-sm', categoryMeta.color)}>
            {categoryMeta.en}
          </span>
        </div>

        {/* Text body */}
        <div className="flex-1 min-w-0 p-5 md:p-6 space-y-3">
          <h3 className="font-display text-lg md:text-xl text-brown leading-tight">{name}</h3>
          <p className="font-body text-sm text-charcoal/60 leading-relaxed line-clamp-3">{blurb}</p>

          {/* Meta row */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
            <span className="flex items-center gap-1.5 font-body text-xs text-charcoal/40">
              <Footprints size={12} strokeWidth={1.5} className="text-gold/60" />
              {walkLabel}
            </span>
            <span className="flex items-center gap-1.5 font-body text-xs text-charcoal/40">
              <Bike size={12} strokeWidth={1.5} className="text-gold/60" />
              {bikeLabel}
            </span>
            <span className="flex items-center gap-1.5 font-body text-xs text-charcoal/40">
              <Clock size={12} strokeWidth={1.5} className="text-gold/60" />
              ~{place.visitMins} min
            </span>
            {entryLabel && (
              <span className="flex items-center gap-1.5 font-body text-xs text-charcoal/40">
                <Ticket size={12} strokeWidth={1.5} className="text-gold/60" />
                {entryLabel}
              </span>
            )}
            {place.openHours && (
              <span className="flex items-center gap-1.5 font-body text-xs text-charcoal/40">
                <MapPin size={12} strokeWidth={1.5} className="text-gold/60" />
                {openLabel.replace('{hours}', place.openHours)}
              </span>
            )}
          </div>

          {/* Note (itinerary context) */}
          {note && (
            <p className="font-body text-xs italic text-charcoal/45 border-l-2 border-gold/30 pl-3 leading-relaxed">
              {note}
            </p>
          )}

          {/* Tip */}
          {tip && (
            <div className="bg-gold/6 border border-gold/20 rounded-xl px-4 py-3">
              <p className="font-body text-[10px] uppercase tracking-widest text-gold/70 font-semibold mb-1">
                {tipLabel}
              </p>
              <p className="font-body text-xs text-charcoal/55 leading-relaxed">{tip}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

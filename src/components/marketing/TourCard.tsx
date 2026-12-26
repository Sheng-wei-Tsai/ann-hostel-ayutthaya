import { hostel } from '@/lib/hostel'
import * as React from 'react'
import Image from 'next/image'
import { Clock, Users, Landmark, ArrowRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

export interface TourCardData {
  slug: string
  title: string
  description: string
  durationMin: number
  priceThb: number
  maxPax: number
  coverBlobKey: string | null
  includes: string[]
}

interface TourCardProps {
  tour: TourCardData
  locale: string
  onAddToBooking?: () => void
  className?: string
  variant?: 'default' | 'featured'
}

// Tours are booked over WhatsApp with the owner (same number as the footer
// and confirmation emails), with the tour name prefilled.
function tourWhatsappUrl(title: string): string {
  const text = encodeURIComponent(`Hi UNIT 2! I'd like to book the "${title}" tour.`)
  return `${hostel.whatsapp}?text=${text}`
}

export function TourCard({ tour, onAddToBooking, className, variant = 'default' }: TourCardProps) {
  const t = useTranslations('tours')

  if (variant === 'featured') {
    return (
      <article
        className={cn(
          'group relative bg-cream rounded-xl overflow-hidden',
          'border border-sand/50 shadow-card',
          'hover:shadow-float transition-all duration-base',
          'flex flex-col md:flex-row',
          className,
        )}
      >
        {/* Image — left 55% on desktop */}
        <div className="relative aspect-3/2 md:aspect-auto md:w-[55%] md:shrink-0 bg-sand overflow-hidden">
          {tour.coverBlobKey ? (
            <Image
              src={`/photos/tours/${tour.coverBlobKey}`}
              alt={tour.title}
              fill
              className="object-cover transition-transform duration-slow group-hover:scale-[1.03]"
              sizes="(max-width: 768px) 100vw, 55vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="absolute inset-0 bg-linear-to-br from-sand via-cream/80 to-sand/60" />
              <Landmark size={48} className="text-brown/15 relative z-10" strokeWidth={1} />
            </div>
          )}
          <div className="absolute inset-0 bg-linear-to-t from-charcoal/40 via-transparent to-transparent" />
          <div className="absolute top-3 left-3">
            <div className="flex items-center gap-1.5 bg-cream/90 backdrop-blur-sm rounded-full px-2.5 py-1 shadow-sm">
              <Clock size={10} className="text-brown/60" strokeWidth={1.5} />
              <span className="font-body text-[11px] text-charcoal/70 leading-none">
                {t('duration', { min: tour.durationMin })}
              </span>
            </div>
          </div>
        </div>

        {/* Content — right 45% */}
        <div className="flex flex-col justify-between p-7 md:p-10 flex-1">
          <div className="space-y-4">
            <p className="eyebrow text-brown/50">Featured Tour</p>
            <h3 className="font-display text-2xl md:text-3xl text-brown leading-snug">{tour.title}</h3>
            <p className="text-sm font-body text-charcoal/55 leading-relaxed">{tour.description}</p>
            {tour.includes.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tour.includes.slice(0, 3).map((item) => (
                  <span key={item} className="text-[11px] font-body text-brown/65 bg-sand/50 rounded-full px-2.5 py-0.5">
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between mt-6 pt-5 border-t border-sand/60">
            <div>
              <span className="font-display text-3xl text-gold leading-none">{tour.priceThb}</span>
              <span className="font-body text-xs text-charcoal/45 ml-1.5">THB / person</span>
            </div>
            <div className="flex items-center gap-3">
              {onAddToBooking && (
                <button
                  onClick={onAddToBooking}
                  className="text-xs font-body font-medium text-charcoal/50 hover:text-brown transition-colors duration-fast"
                >
                  {t('addToStay')}
                </button>
              )}
              <a
                href={tourWhatsappUrl(tour.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-body font-semibold text-cream bg-terracotta hover:bg-terracotta/90 rounded-full px-5 py-2.5 transition-all duration-fast btn-primary"
              >
                {t('book')}
                <ArrowRight size={13} />
              </a>
            </div>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article
      className={cn(
        'group relative bg-cream rounded-xl overflow-hidden',
        'border border-sand/50 shadow-card card-spring',
        className,
      )}
    >
      {/* Cover image */}
      <div className="relative aspect-3/2 bg-sand overflow-hidden">
        {tour.coverBlobKey ? (
          <Image
            src={`/photos/tours/${tour.coverBlobKey}`}
            alt={tour.title}
            fill
            className="object-cover transition-transform duration-slow group-hover:scale-[1.04]"
            sizes="(max-width: 768px) 85vw, 33vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="absolute inset-0 bg-linear-to-br from-sand via-cream/80 to-sand/60" />
            <Landmark size={32} className="text-brown/15 relative z-10" strokeWidth={1} />
          </div>
        )}

        {/* Bottom gradient for readability */}
        <div className="absolute inset-0 bg-linear-to-t from-charcoal/50 via-transparent to-transparent" />

        {/* Duration badge — top left */}
        <div className="absolute top-3 left-3">
          <div className="flex items-center gap-1.5 bg-cream/90 backdrop-blur-sm rounded-full px-2.5 py-1 shadow-sm">
            <Clock size={10} className="text-brown/60" strokeWidth={1.5} />
            <span className="font-body text-[11px] text-charcoal/70 leading-none">
              {t('duration', { min: tour.durationMin })}
            </span>
          </div>
        </div>

        {/* Price — bottom right overlay */}
        <div className="absolute bottom-3 right-3">
          <div className="bg-charcoal/75 backdrop-blur-sm rounded-lg px-3 py-2 text-right">
            <span className="font-display text-xl text-gold leading-none">{tour.priceThb}</span>
            <span className="font-body text-[10px] text-cream/55 ml-1">THB</span>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-3">
        {/* Title */}
        <h3 className="font-display text-xl text-brown leading-snug">{tour.title}</h3>

        {/* Description */}
        <p className="text-sm font-body text-charcoal/55 line-clamp-2 leading-relaxed">
          {tour.description}
        </p>

        {/* Includes — pill tags */}
        {tour.includes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {tour.includes.slice(0, 3).map((item) => (
              <span
                key={item}
                className="text-[11px] font-body text-brown/65 bg-sand/50 rounded-full px-2.5 py-0.5"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {/* Footer row */}
        <div className="flex items-center justify-between pt-1">
          <span className="flex items-center gap-1.5 text-xs font-body text-charcoal/40">
            <Users size={11} strokeWidth={1.5} />
            {t('maxPax', { n: tour.maxPax })}
          </span>

          <div className="flex items-center gap-2">
            {onAddToBooking && (
              <button
                onClick={onAddToBooking}
                className="text-xs font-body font-medium text-charcoal/50 hover:text-brown transition-colors duration-fast"
              >
                {t('addToStay')}
              </button>
            )}
            <a
              href={tourWhatsappUrl(tour.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-body font-medium text-terracotta group-hover:gap-1.5 transition-all duration-fast"
            >
              {t('book')}
              <ArrowRight size={13} />
            </a>
          </div>
        </div>
      </div>
    </article>
  )
}

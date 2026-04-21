import * as React from 'react'
import Image from 'next/image'
import { Clock, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Link } from '@/lib/i18n'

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
}

export function TourCard({ tour, onAddToBooking, className }: TourCardProps) {
  const t = useTranslations('tours')

  return (
    <article
      className={cn(
        'group rounded-2xl bg-white border border-sand/50 overflow-hidden shadow-card',
        'hover:shadow-float transition-shadow duration-base',
        className
      )}
    >
      {/* Cover image */}
      <div className="relative aspect-[16/9] bg-sand overflow-hidden">
        {tour.coverBlobKey ? (
          <Image
            src={`/photos/tours/${tour.coverBlobKey}`}
            alt={tour.title}
            fill
            className="object-cover group-hover:scale-[1.02] transition-transform duration-slow"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-4xl opacity-20">🏛️</span>
          </div>
        )}
        <div className="absolute top-3 left-3">
          <Badge variant="gold" className="text-xs">
            {t('from')} {tour.priceThb} THB {t('perPerson')}
          </Badge>
        </div>
      </div>

      <div className="p-5 space-y-3">
        <h3 className="font-display text-lg text-brown leading-snug">{tour.title}</h3>

        <p className="text-sm font-body text-charcoal/60 line-clamp-2">{tour.description}</p>

        {/* Meta */}
        <div className="flex items-center gap-4 text-xs font-body text-charcoal/50">
          <span className="flex items-center gap-1">
            <Clock size={12} className="text-celadon" />
            {t('duration', { min: tour.durationMin })}
          </span>
          <span className="flex items-center gap-1">
            <Users size={12} className="text-celadon" />
            {t('maxPax', { n: tour.maxPax })}
          </span>
        </div>

        {/* Includes */}
        {tour.includes.length > 0 && (
          <ul className="space-y-1">
            {tour.includes.slice(0, 3).map((item) => (
              <li key={item} className="flex items-start gap-1.5 text-xs font-body text-charcoal/60">
                <span className="text-success mt-0.5 shrink-0">✓</span>
                {item}
              </li>
            ))}
          </ul>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 pt-1">
          <Button asChild variant="primary" size="sm" className="flex-1">
            <Link href={`/tours/${tour.slug}`}>{t('book')}</Link>
          </Button>
          {onAddToBooking && (
            <Button
              variant="outline"
              size="sm"
              onClick={onAddToBooking}
              className="flex-1"
            >
              {t('addToStay')}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

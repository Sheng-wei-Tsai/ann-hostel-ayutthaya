'use client'

// Live availability section — uses SSE stream hook.
// No polling. Per CLAUDE.md: use useAvailabilityStream() only.

import * as React from 'react'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { useAvailabilityStream } from '@/lib/hooks/useAvailabilityStream'
import { DateRangePicker } from '@/components/booking/DateRangePicker'
import { Button } from '@/components/ui/button'
import { Link } from '@/lib/i18n'

interface AvailabilitySectionProps {
  locale: string
}

function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function AvailabilitySection({ locale }: AvailabilitySectionProps) {
  const t = useTranslations('home.availability')

  const today = toYMD(new Date())
  const defaultOut = toYMD(new Date(Date.now() + 2 * 86_400_000))

  const [checkIn, setCheckIn] = useState<string | null>(today)
  const [checkOut, setCheckOut] = useState<string | null>(defaultOut)

  const { beds, connected } = useAvailabilityStream({
    from: checkIn ?? today,
    to: checkOut ?? defaultOut,
    enabled: !!(checkIn && checkOut),
  })

  // Count available beds across all genders for the selected range
  const uniqueAvailableBeds = new Set(
    beds.filter((b) => b.status === 'available').map((b) => b.bedId)
  ).size

  const allBooked = beds.length > 0 && uniqueAvailableBeds === 0
  const hasSelection = !!(checkIn && checkOut)

  return (
    <section
      id="availability"
      className="py-20 px-5 bg-sand/20"
      aria-label={t('title')}
    >
      <div className="max-w-content mx-auto">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span
              className={cn(
                'h-2 w-2 rounded-full shrink-0',
                connected ? 'bg-success availability-pulse' : 'bg-sand'
              )}
              aria-hidden="true"
            />
            <h2 className="font-display text-3xl md:text-4xl text-brown">{t('title')}</h2>
          </div>
          <p className="text-sm font-body text-charcoal/60">{t('subtitle')}</p>
        </div>

        <div className="max-w-md mx-auto space-y-6">
          {/* Date picker */}
          <div className="bg-white rounded-2xl shadow-card border border-sand/50 p-5">
            <DateRangePicker
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(ci, co) => {
                setCheckIn(ci)
                setCheckOut(co)
              }}
            />
          </div>

          {/* Availability result */}
          {hasSelection && (
            <div
              className={cn(
                'rounded-2xl border p-5 text-center transition-all duration-base',
                allBooked
                  ? 'border-error/30 bg-error/5'
                  : 'border-success/30 bg-success/5'
              )}
            >
              {allBooked ? (
                <>
                  <p className="font-display text-xl text-error mb-1">{t('allBooked')}</p>
                  <p className="text-sm font-body text-charcoal/60">{t('justTaken')}</p>
                </>
              ) : (
                <>
                  <p className="font-display text-3xl text-success mb-1">
                    {uniqueAvailableBeds}
                  </p>
                  <p className="text-sm font-body text-charcoal/60">
                    {t('bedsLeft', { count: uniqueAvailableBeds })}
                  </p>
                </>
              )}
            </div>
          )}

          {/* Book CTA */}
          {hasSelection && !allBooked && (
            <Button asChild size="lg" className="w-full">
              <Link
                href={`/book?from=${checkIn}&to=${checkOut}`}
              >
                {t('checkAvailability') ?? 'Book Now'}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

'use client'

// Live availability section — uses SSE stream hook.
// No polling. Per CLAUDE.md: use useAvailabilityStream() only.

import * as React from 'react'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAvailabilityStream } from '@/lib/hooks/useAvailabilityStream'
import { DateRangePicker } from '@/components/booking/DateRangePicker'
import { Button } from '@/components/ui/button'
import { Link } from '@/lib/i18n'

function toYMD(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function AvailabilitySection() {
  const t = useTranslations('home.availability')

  const today = toYMD(new Date())
  const defaultOut = toYMD(new Date(Date.now() + 2 * 86_400_000))

  const [checkIn, setCheckIn] = useState<string | null>(today)
  const [checkOut, setCheckOut] = useState<string | null>(defaultOut)

  const { beds, connected, lastUpdated, error } = useAvailabilityStream({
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
  // Loading lasts only until the first snapshot arrives (or the stream errors).
  // Keying off beds.length would spin forever if the snapshot is empty or the
  // server never delivers one.
  const isLoading = hasSelection && connected && lastUpdated === null && !error

  return (
    <section
      id="availability"
      className="py-20 px-5 bg-sand/20"
      aria-label={t('title')}
    >
      <div className="max-w-content mx-auto">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <span
              className={cn(
                'h-2 w-2 rounded-full shrink-0 transition-colors duration-base',
                connected ? 'bg-success availability-pulse' : 'bg-sand'
              )}
              aria-hidden="true"
            />
            <h2 className="font-display text-3xl md:text-4xl text-brown">{t('title')}</h2>
          </div>
          <p className="text-sm font-body text-charcoal/55 italic">{t('subtitle')}</p>
        </div>

        <div className="max-w-md mx-auto space-y-5">
          {/* Date picker */}
          <div className="bg-cream rounded-xl shadow-card border border-sand/50 p-5">
            <DateRangePicker
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(ci, co) => {
                setCheckIn(ci)
                setCheckOut(co)
              }}
            />
          </div>

          {/* Loading state — skeleton matching the result box */}
          {isLoading && (
            <div
              className="rounded-xl border border-sand/60 bg-cream p-5 text-center animate-pulse"
              aria-live="polite"
              aria-busy="true"
            >
              <div className="mx-auto h-8 w-12 rounded-md bg-sand/60 mb-2" />
              <div className="mx-auto h-3 w-32 rounded bg-sand/40 mb-3" />
              <div className="flex items-center justify-center gap-1.5 text-xs font-body text-charcoal/40">
                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                <span>{t('checking')}</span>
              </div>
            </div>
          )}

          {/* Availability result */}
          {hasSelection && !isLoading && beds.length > 0 && (
            <div
              className={cn(
                'rounded-xl border p-5 text-center transition-all duration-base',
                allBooked
                  ? 'border-error/30 bg-error/5'
                  : 'border-success/30 bg-success/5'
              )}
              aria-live="polite"
            >
              {allBooked ? (
                <>
                  <p className="font-display text-xl text-error mb-1">{t('allBooked')}</p>
                  <p className="text-sm font-body text-charcoal/55 italic">{t('justTaken')}</p>
                </>
              ) : (
                <>
                  <p className="font-display text-4xl text-success mb-1 leading-none">
                    {uniqueAvailableBeds}
                  </p>
                  <p className="text-sm font-body text-charcoal/55">
                    {t('bedsLeft', { count: uniqueAvailableBeds })}
                  </p>
                </>
              )}
            </div>
          )}

          {/* Book CTA */}
          {hasSelection && !allBooked && beds.length > 0 && (
            <Button asChild size="lg" className="w-full">
              <Link href={`/book?from=${checkIn}&to=${checkOut}`}>
                {t('bookNow')}
              </Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

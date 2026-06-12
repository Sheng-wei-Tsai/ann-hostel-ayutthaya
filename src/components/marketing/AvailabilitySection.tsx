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

          {/* Loading state — editorial strip placeholder */}
          {isLoading && (
            <div
              className="border-y border-gold/25 py-6 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-charcoal/40"
              aria-live="polite"
              aria-busy="true"
            >
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              <span>{t('checking')}</span>
            </div>
          )}

          {/* Stream failed before delivering a snapshot — say so instead of
              spinning forever or showing nothing. */}
          {hasSelection && !isLoading && error && beds.length === 0 && (
            <div
              className="border-y border-error/30 py-6 text-center"
              aria-live="polite"
            >
              <p className="text-sm font-body text-charcoal/65">{t('loadFailed')}</p>
            </div>
          )}

          {/* Availability result — editorial strip, not a boxed widget */}
          {hasSelection && !isLoading && beds.length > 0 && (
            <div
              className="border-y border-gold/25 py-5 flex items-end justify-between gap-4"
              aria-live="polite"
            >
              {allBooked ? (
                <>
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-5xl leading-none text-terracotta tabular-nums">0</span>
                    <span className="font-display text-xl text-terracotta">{t('allBooked')}</span>
                  </div>
                  <p className="text-sm font-body text-charcoal/55 italic text-right">{t('justTaken')}</p>
                </>
              ) : (
                <>
                  <p className="flex items-baseline gap-3">
                    <span className="font-display text-5xl leading-none text-brown tabular-nums">
                      {uniqueAvailableBeds}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-charcoal/45">
                      {uniqueAvailableBeds === 1 ? t('bedsLabelOne') : t('bedsLabel')}
                    </span>
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold whitespace-nowrap">
                    350 THB · {t('perNightLabel')}
                  </p>
                </>
              )}
            </div>
          )}

          {/* Book CTA — same editorial block as the hero CTA */}
          {hasSelection && !allBooked && beds.length > 0 && (
            <Link
              href={`/book?from=${checkIn}&to=${checkOut}`}
              className="group flex w-full items-center justify-center gap-4 bg-brown px-8 py-4 text-cream hover:bg-charcoal transition-colors duration-200"
            >
              <span className="font-display text-base lowercase tracking-tight">
                {t('bookNow').toLowerCase()}
              </span>
              <span
                aria-hidden
                className="font-mono text-base text-cream/70 transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

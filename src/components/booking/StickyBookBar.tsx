'use client'

// Sticky bottom bar on mobile — shows pricing summary and Book CTA.
// Appears once dates + at least one bed are selected.

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { formatThb } from '@/lib/utils'
import { buildPricingBreakdown, weeklyRateForNights } from '@/lib/pricing'

interface StickyBookBarProps {
  checkIn: string | null
  checkOut: string | null
  selectedBedCount: number
  pricePerNightThb: number
  onBook: () => void
  disabled?: boolean
  loading?: boolean
  className?: string
}

export function StickyBookBar({
  checkIn,
  checkOut,
  selectedBedCount,
  pricePerNightThb,
  onBook,
  disabled,
  loading,
  className,
}: StickyBookBarProps) {
  const t = useTranslations('book')

  const visible = !!(checkIn && checkOut && selectedBedCount > 0)
  const pricing =
    visible
      ? buildPricingBreakdown(selectedBedCount, checkIn!, checkOut!, pricePerNightThb, 0)
      : null
  // pricing.subtotalThb is already discounted when weeklyApplied. originalSubtotal
  // is the flat-rate equivalent — used to show the strike-through "before" price.
  const originalSubtotal = pricing
    ? pricing.pricePerNightThb * pricing.nights * pricing.bedCount
    : 0
  const weeklySavings = pricing && pricing.weeklyApplied
    ? originalSubtotal - pricing.subtotalThb
    : 0
  const projectedWeekly =
    pricing && pricing.nights >= 5 && pricing.nights <= 6
      ? weeklyRateForNights(7, pricePerNightThb)
      : null
  const nightsToWeekly = projectedWeekly && pricing ? 7 - pricing.nights : 0

  return (
    <div
      className={cn(
        'fixed bottom-0 inset-x-0 z-40 md:hidden',
        'bg-cream/97 backdrop-blur-md border-t border-charcoal/15',
        'transition-all duration-base',
        visible ? 'translate-y-0' : 'translate-y-full pointer-events-none',
        className
      )}
      aria-hidden={!visible}
      // @ts-expect-error — `inert` is a valid HTML attribute, types lag the spec
      inert={!visible ? '' : undefined}
    >
      <div className="flex items-center justify-between gap-4 px-6 py-4 safe-area-inset-bottom">
        {pricing && (
          <div className="flex flex-col min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/40 truncate">
              {t('summary.nights', { count: pricing.nights })} · ×{pricing.bedCount}
            </span>
            {pricing.weeklyApplied ? (
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-display text-xl text-brown leading-tight">
                  {formatThb(pricing.subtotalThb)}
                </span>
                <span className="font-mono text-[10px] text-charcoal/30 line-through tabular-nums">
                  {formatThb(originalSubtotal)}
                </span>
              </div>
            ) : (
              <span className="font-display text-xl text-brown leading-tight mt-0.5">
                {formatThb(pricing.subtotalThb)}
              </span>
            )}
            {pricing.weeklyApplied && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-celadon mt-0.5">
                — {t('summary.weeklySavings', { amount: formatThb(weeklySavings) })}
              </span>
            )}
            {!pricing.weeklyApplied && projectedWeekly && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-celadon mt-0.5">
                {nightsToWeekly === 1
                  ? t('summary.weeklyHintOne', {
                      amount: formatThb(projectedWeekly.savingsThb * pricing.bedCount),
                    })
                  : t('summary.weeklyHintMore', {
                      count: nightsToWeekly,
                      amount: formatThb(projectedWeekly.savingsThb * pricing.bedCount),
                    })}
              </span>
            )}
            {!pricing.weeklyApplied && !projectedWeekly && (
              <span className="font-mono text-[10px] uppercase tracking-wider text-charcoal/40 mt-0.5">
                ※ {t('summary.payOnArrival')}
              </span>
            )}
          </div>
        )}
        <Button
          onClick={onBook}
          disabled={disabled || loading || !visible}
          size="lg"
          className="shrink-0"
        >
          {t('cta.reserve')} →
        </Button>
      </div>
    </div>
  )
}

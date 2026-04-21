'use client'

// Sticky bottom bar on mobile — shows pricing summary and Book CTA.
// Appears once dates + at least one bed are selected.

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { formatThb } from '@/lib/utils'
import { buildPricingBreakdown } from '@/lib/pricing'

interface StickyBookBarProps {
  checkIn: string | null
  checkOut: string | null
  selectedBedCount: number
  pricePerNightThb: number
  depositPercent: number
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
  depositPercent,
  onBook,
  disabled,
  loading,
  className,
}: StickyBookBarProps) {
  const t = useTranslations('book')

  const visible = !!(checkIn && checkOut && selectedBedCount > 0)
  const pricing =
    visible
      ? buildPricingBreakdown(
          selectedBedCount,
          checkIn!,
          checkOut!,
          pricePerNightThb,
          depositPercent
        )
      : null

  return (
    <div
      className={cn(
        'fixed bottom-0 inset-x-0 z-40 md:hidden',
        'bg-cream/95 backdrop-blur-sm border-t border-sand shadow-float',
        'transition-all duration-base',
        visible ? 'translate-y-0' : 'translate-y-full pointer-events-none',
        className
      )}
      aria-hidden={!visible}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-3 safe-area-inset-bottom">
        {pricing && (
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-body text-charcoal/50 truncate">
              {pricing.nights} {pricing.nights === 1 ? 'night' : 'nights'} · {pricing.bedCount} bed
              {pricing.bedCount > 1 ? 's' : ''}
            </span>
            <span className="text-base font-display text-brown leading-tight">
              {formatThb(pricing.subtotalThb)}
            </span>
            <span className="text-xs font-body text-charcoal/50">
              {formatThb(pricing.depositThb)} deposit now
            </span>
          </div>
        )}
        <Button
          onClick={onBook}
          disabled={disabled || loading || !visible}
          size="lg"
          className="shrink-0"
        >
          {t('payment.payDeposit', { amount: pricing?.depositThb ?? 0 })}
        </Button>
      </div>
    </div>
  )
}

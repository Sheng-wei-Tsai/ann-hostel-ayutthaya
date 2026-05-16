'use client'

import * as React from 'react'
import { useState, useCallback, useMemo } from 'react'
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import { useTranslations, useLocale } from 'next-intl'
import { cn, formatDate } from '@/lib/utils'
import { calculateNights } from '@/lib/pricing'

interface DateRangePickerProps {
  checkIn: string | null
  checkOut: string | null
  onChange: (checkIn: string | null, checkOut: string | null) => void
  minDate?: string  // YYYY-MM-DD, defaults to today
  maxNights?: number
  /** Show two months side-by-side on lg+ screens */
  doubleMonth?: boolean
  className?: string
}

// Day/month labels derived at runtime via Intl — see MonthGrid

function toYMD(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function addMonths(date: Date, n: number): Date {
  const d = new Date(date)
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  return d
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month, 1).getDay()
}

// ─── Single month grid ────────────────────────────────────────────────────────

interface MonthGridProps {
  year: number
  month: number
  checkIn: string | null
  checkOut: string | null
  hovered: string | null
  min: string
  maxNights: number
  showPrev: boolean
  showNext: boolean
  onPrev: () => void
  onNext: () => void
  onDayClick: (day: string) => void
  onDayHover: (day: string | null) => void
  isInRange: (day: string) => boolean
  isDisabled: (day: string) => boolean
}

function MonthGrid({
  year, month,
  checkIn, checkOut, hovered,
  showPrev, showNext,
  onPrev, onNext,
  onDayClick, onDayHover,
  isInRange, isDisabled,
}: MonthGridProps) {
  const t = useTranslations('book.dates')
  const locale = useLocale()
  const today = toYMD(new Date())
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfWeek(year, month)

  // Locale-aware day/month labels via Intl
  const dayNames = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: 'short' })
    // Jan 7 2024 was a Sunday — iterate Sun→Sat
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + i)))
  }, [locale])
  const monthLabel = useMemo(() =>
    new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, month)),
    [locale, year, month]
  )

  const cells: Array<string | null> = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => {
      const d = i + 1
      return `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    }),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={onPrev}
          className={cn(
            'text-charcoal/40 hover:text-brown transition-colors',
            !showPrev && 'invisible'
          )}
          aria-label={t('prevMonth')}
        >
          <ChevronLeft size={18} strokeWidth={1.25} />
        </button>
        <span className="font-display text-xl lowercase text-brown tracking-tight">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={onNext}
          className={cn(
            'text-charcoal/40 hover:text-brown transition-colors',
            !showNext && 'invisible'
          )}
          aria-label={t('nextMonth')}
        >
          <ChevronRight size={18} strokeWidth={1.25} />
        </button>
      </div>

      {/* Day-of-week labels */}
      <div className="grid grid-cols-7 mb-2 border-b border-charcoal/10 pb-2">
        {dayNames.map((d) => (
          <div key={d} className="text-center font-mono text-[10px] uppercase tracking-wider text-charcoal/35 py-1">
            {d.slice(0, 2)}
          </div>
        ))}
      </div>

      {/* Calendar cells */}
      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} className="min-h-[44px]" />

          const isCheckIn = day === checkIn
          const isCheckOut = day === checkOut
          const inRange = isInRange(day)
          const disabled = isDisabled(day)
          const isToday = day === today
          const isHovered = day === hovered && checkIn && !checkOut
          const isEndpoint = isCheckIn || isCheckOut

          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              aria-label={day}
              aria-pressed={isEndpoint}
              onClick={() => onDayClick(day)}
              onMouseEnter={() => onDayHover(day)}
              onMouseLeave={() => onDayHover(null)}
              className={cn(
                'relative min-h-[44px] w-full flex items-center justify-center font-mono text-sm tabular-nums',
                'transition-colors duration-fast',
                disabled && 'text-charcoal/15 cursor-not-allowed',
                !disabled && !isEndpoint && 'text-charcoal/70 hover:text-brown cursor-pointer',
                inRange && 'bg-sand/40 text-charcoal',
                isToday && !isEndpoint && 'text-brown',
                isEndpoint && 'bg-brown text-cream font-semibold z-10',
                isHovered && !disabled && !isEndpoint && 'bg-sand/30',
              )}
            >
              {isToday && !isEndpoint && (
                <span aria-hidden className="absolute bottom-1 h-px w-3 bg-brown" />
              )}
              {parseInt(day.slice(8), 10)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── DateRangePicker ──────────────────────────────────────────────────────────

export function DateRangePicker({
  checkIn,
  checkOut,
  onChange,
  minDate,
  maxNights = 30,
  doubleMonth = false,
  className,
}: DateRangePickerProps) {
  const t = useTranslations('book.dates')
  const locale = useLocale()
  const today = toYMD(new Date())
  const min = minDate ?? today

  const [viewDate, setViewDate] = useState<Date>(() => {
    const base = checkIn ? new Date(`${checkIn}T00:00:00`) : new Date()
    base.setDate(1)
    return base
  })
  const [hovered, setHovered] = useState<string | null>(null)

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const nextMonthDate = addMonths(viewDate, 1)
  const year2 = nextMonthDate.getFullYear()
  const month2 = nextMonthDate.getMonth()

  const prevMonth = useCallback(() => setViewDate((d) => addMonths(d, -1)), [])
  const nextMonth = useCallback(() => setViewDate((d) => addMonths(d, 1)), [])

  function isDisabled(day: string): boolean {
    if (day < min) return true
    if (checkIn && !checkOut) {
      const nights = calculateNights(checkIn, day)
      if (nights > maxNights) return true
      if (day <= checkIn) return true
    }
    return false
  }

  function isInRange(day: string): boolean {
    if (!checkIn || (!checkOut && !hovered)) return false
    const end = checkOut ?? hovered!
    return day > checkIn && day < end
  }

  function handleDayClick(day: string) {
    if (isDisabled(day)) return
    if (!checkIn || (checkIn && checkOut)) {
      onChange(day, null)
    } else {
      if (day > checkIn) {
        onChange(checkIn, day)
      } else {
        onChange(day, null)
      }
    }
  }

  const nights = checkIn && checkOut ? calculateNights(checkIn, checkOut) : 0

  const sharedProps = {
    checkIn, checkOut, hovered, min, maxNights,
    onDayClick: handleDayClick,
    onDayHover: setHovered,
    isInRange, isDisabled,
  }

  return (
    <div className={cn('select-none', className)}>
      {doubleMonth ? (
        /* Desktop: two months side-by-side; mobile: single month */
        <>
          {/* Mobile — single month (default) */}
          <div className="lg:hidden">
            <MonthGrid
              {...sharedProps}
              year={year} month={month}
              showPrev showNext
              onPrev={prevMonth} onNext={nextMonth}
            />
          </div>

          {/* Desktop — two months */}
          <div className="hidden lg:grid lg:grid-cols-2 lg:gap-8">
            <MonthGrid
              {...sharedProps}
              year={year} month={month}
              showPrev showNext={false}
              onPrev={prevMonth} onNext={nextMonth}
            />
            <MonthGrid
              {...sharedProps}
              year={year2} month={month2}
              showPrev={false} showNext
              onPrev={prevMonth} onNext={nextMonth}
            />
          </div>
        </>
      ) : (
        <MonthGrid
          {...sharedProps}
          year={year} month={month}
          showPrev showNext
          onPrev={prevMonth} onNext={nextMonth}
        />
      )}

      {/* Summary */}
      {checkIn && (
        <div className="mt-8 pt-6 border-t border-charcoal/10">
          {checkOut ? (
            <div className="flex items-baseline justify-between font-body">
              <div className="flex items-baseline gap-3 text-sm text-charcoal/70">
                <span className="font-mono tabular-nums">
                  {formatDate(checkIn, locale, { day: 'numeric', month: 'short' })}
                </span>
                <span className="text-charcoal/30">→</span>
                <span className="font-mono tabular-nums">
                  {formatDate(checkOut, locale, { day: 'numeric', month: 'short' })}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl text-brown leading-none tabular-nums">{nights}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-charcoal/40">
                  {nights === 1 ? t('nights', { count: nights }) : t('nights_other', { count: nights })}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-charcoal/40">
              <CalendarDays size={12} strokeWidth={1.25} />
              <span>{t('selectCheckout')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

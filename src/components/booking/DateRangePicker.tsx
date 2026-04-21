'use client'

import * as React from 'react'
import { useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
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

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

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
  const today = toYMD(new Date())
  const daysInMonth = getDaysInMonth(year, month)
  const firstDay = getFirstDayOfWeek(year, month)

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
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={onPrev}
          className={cn(
            'p-1.5 rounded-lg hover:bg-sand/50 text-charcoal/60 hover:text-brown transition-colors',
            !showPrev && 'invisible'
          )}
          aria-label="Previous month"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="font-display text-base text-brown">
          {MONTHS[month]} {year}
        </span>
        <button
          type="button"
          onClick={onNext}
          className={cn(
            'p-1.5 rounded-lg hover:bg-sand/50 text-charcoal/60 hover:text-brown transition-colors',
            !showNext && 'invisible'
          )}
          aria-label="Next month"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Day-of-week labels */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS.map((d) => (
          <div key={d} className="text-center text-xs font-body font-medium text-charcoal/40 py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar cells */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} />

          const isCheckIn = day === checkIn
          const isCheckOut = day === checkOut
          const inRange = isInRange(day)
          const disabled = isDisabled(day)
          const isToday = day === today
          const isHovered = day === hovered && checkIn && !checkOut

          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              aria-label={day}
              aria-pressed={isCheckIn || isCheckOut}
              onClick={() => onDayClick(day)}
              onMouseEnter={() => onDayHover(day)}
              onMouseLeave={() => onDayHover(null)}
              className={cn(
                'relative h-9 w-full flex items-center justify-center text-sm font-body rounded-lg',
                'transition-colors duration-fast',
                disabled && 'opacity-30 cursor-not-allowed',
                !disabled && !isCheckIn && !isCheckOut && 'hover:bg-sand/50 cursor-pointer',
                inRange && 'bg-sand/60 rounded-none',
                isToday && !isCheckIn && !isCheckOut && 'font-semibold text-brown',
                (isCheckIn || isCheckOut) && 'bg-brown text-cream rounded-lg font-medium z-10',
                isHovered && !disabled && 'bg-sand/50',
              )}
            >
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
        <div className="mt-4 flex items-center gap-2 text-sm font-body text-charcoal/60">
          <CalendarDays size={14} className="text-celadon shrink-0" />
          {checkOut ? (
            <span>
              {checkIn} → {checkOut}
              {' · '}
              <strong className="text-brown">{nights}</strong>{' '}
              {nights === 1 ? t('nights', { count: nights }) : t('nights_other', { count: nights })}
            </span>
          ) : (
            <span className="text-charcoal/40">Select check-out date</span>
          )}
        </div>
      )}
    </div>
  )
}

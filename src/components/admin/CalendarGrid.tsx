'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { rangeForMonth } from '@/lib/month-range'
import { BlackoutDialog } from './BlackoutDialog'

export interface CalendarReservation {
  code: string
  bedId: number
  bedLabel: string
  roomCode: string
  checkIn: string   // YYYY-MM-DD
  checkOut: string  // YYYY-MM-DD
  guestName: string
  status: string
}

export interface CalendarBlackout {
  id: number
  bedId: number
  bedLabel: string
  roomCode: string
  startsOn: string
  endsOn: string
  reason: string | null
}

interface Props {
  /** The month the other props were loaded for. `month` is zero-based. */
  year: number
  month: number
  reservations: CalendarReservation[]
  blackouts: CalendarBlackout[]
  beds: { id: number; label: string; roomCode: string }[]
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

function toISO(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function todayBangkok(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' })
}

function monthHref(year: number, month: number): string {
  return `/admin/calendar?month=${rangeForMonth(year, month).start.slice(0, 7)}`
}

export function CalendarGrid({ year, month, reservations, blackouts, beds }: Props) {
  const today = todayBangkok()
  const [blackoutTarget, setBlackoutTarget] = useState<{
    bedId: number
    date: string
  } | null>(null)

  const days = daysInMonth(year, month)

  // Build lookup: date → bedId → { type, label }
  const resMap = new Map<string, Map<number, string>>()
  for (const r of reservations) {
    const ci = new Date(r.checkIn + 'T00:00:00')
    const co = new Date(r.checkOut + 'T00:00:00')
    for (let d = new Date(ci); d < co; d.setDate(d.getDate() + 1)) {
      const iso = d.toLocaleDateString('en-CA')
      if (!resMap.has(iso)) resMap.set(iso, new Map())
      resMap.get(iso)!.set(r.bedId, r.status)
    }
  }

  const blackoutMap = new Map<string, Set<number>>()
  for (const b of blackouts) {
    const start = new Date(b.startsOn + 'T00:00:00')
    const end = new Date(b.endsOn + 'T00:00:00')
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const iso = d.toLocaleDateString('en-CA')
      if (!blackoutMap.has(iso)) blackoutMap.set(iso, new Set())
      blackoutMap.get(iso)!.add(b.bedId)
    }
  }

  return (
    <>
      <div className="bg-cream rounded-xl border border-sand overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-sand">
          <h2 className="font-display text-lg text-brown">
            {MONTHS[month]} {year}
          </h2>
          <div className="flex gap-1">
            <Button asChild size="icon" variant="ghost">
              <Link aria-label="Previous month" href={monthHref(year, month - 1)}>
                <ChevronLeft size={16} />
              </Link>
            </Button>
            <Button asChild size="icon" variant="ghost">
              <Link aria-label="Next month" href={monthHref(year, month + 1)}>
                <ChevronRight size={16} />
              </Link>
            </Button>
          </div>
        </div>

        {/* Grid */}
        <div className="overflow-x-auto">
          <table className="text-xs font-body border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-sand/30 px-3 py-2 text-left text-charcoal/50 font-semibold min-w-[120px]">
                  Bed
                </th>
                {Array.from({ length: days }, (_, i) => {
                  const iso = toISO(year, month, i + 1)
                  const isToday = iso === today
                  return (
                    <th
                      key={i}
                      className={`px-1 py-2 text-center font-semibold min-w-[32px] ${
                        isToday ? 'text-terracotta' : 'text-charcoal/50'
                      }`}
                    >
                      {i + 1}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {beds.map((bed) => (
                <tr key={bed.id} className="border-t border-sand/50">
                  <td className="sticky left-0 z-10 bg-cream px-3 py-1.5 text-charcoal/70 whitespace-nowrap">
                    {bed.roomCode === 'male-dorm' ? '♂' : '♀'} {bed.label}
                  </td>
                  {Array.from({ length: days }, (_, i) => {
                    const iso = toISO(year, month, i + 1)
                    const resStatus = resMap.get(iso)?.get(bed.id)
                    const isBlackout = blackoutMap.get(iso)?.has(bed.id)
                    const isToday = iso === today

                    return (
                      <td
                        key={i}
                        className={`text-center py-1 cursor-pointer transition-colors ${
                          isToday ? 'ring-1 ring-inset ring-terracotta/40' : ''
                        }`}
                        title={isBlackout ? 'Blackout' : resStatus ?? ''}
                        onClick={() => setBlackoutTarget({ bedId: bed.id, date: iso })}
                      >
                        {isBlackout ? (
                          <span className="block w-5 h-5 mx-auto rounded bg-charcoal/20" />
                        ) : resStatus ? (
                          <span
                            className={`block w-5 h-5 mx-auto rounded ${
                              resStatus === 'confirmed' || resStatus === 'checkedin'
                                ? 'bg-celadon'
                                : resStatus === 'pending' || resStatus === 'pending_owner_approval'
                                ? 'bg-gold/60'
                                : 'bg-sand'
                            }`}
                          />
                        ) : (
                          <span className="block w-5 h-5 mx-auto rounded hover:bg-sand/60 transition-colors" />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 px-5 py-3 border-t border-sand text-xs font-body text-charcoal/50">
          <LegendItem color="bg-celadon" label="Confirmed / Checked in" />
          <LegendItem color="bg-gold/60" label="Pending" />
          <LegendItem color="bg-charcoal/20" label="Blackout" />
        </div>
      </div>

      {blackoutTarget && (
        <BlackoutDialog
          bedId={blackoutTarget.bedId}
          defaultDate={blackoutTarget.date}
          onClose={() => setBlackoutTarget(null)}
        />
      )}
    </>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-3 h-3 rounded ${color}`} />
      <span>{label}</span>
    </div>
  )
}

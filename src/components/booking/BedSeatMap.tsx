'use client'

// BedSeatMap — interactive bed selection grid.
// Shows all 8 beds (4 male + 4 female) with live availability status.
// Gender invariant enforced visually: only beds matching the guest gender are selectable.

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import type { BedAvailability } from '@/lib/hooks/useAvailabilityStream'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export interface BedOption {
  id: number
  label: string   // 'A' | 'B' | 'C' | 'D'
  roomCode: string  // 'male-dorm' | 'female-dorm'
  gender: 'male' | 'female'
}

interface BedSeatMapProps {
  beds: BedOption[]
  availability: BedAvailability[]   // from useAvailabilityStream or snapshot
  selectedBedIds: number[]
  guestGender: 'male' | 'female' | null
  checkIn: string | null
  checkOut: string | null
  onToggleBed: (bedId: number) => void
  className?: string
}

type BedStatus = 'available' | 'booked' | 'maintenance' | 'blackout' | 'wrong-gender' | 'selected'

function resolveBedStatus(
  bedId: number,
  bedGender: 'male' | 'female',
  guestGender: 'male' | 'female' | null,
  availability: BedAvailability[],
  checkIn: string | null,
  checkOut: string | null,
  selectedIds: number[]
): BedStatus {
  if (selectedIds.includes(bedId)) return 'selected'

  if (guestGender && bedGender !== guestGender) return 'wrong-gender'

  if (!checkIn || !checkOut) return 'available'

  // Check all nights in range
  const nightStatuses = availability.filter(
    (a) => a.bedId === bedId && a.date >= checkIn && a.date < checkOut
  )

  if (nightStatuses.some((n) => n.status === 'booked')) return 'booked'
  if (nightStatuses.some((n) => n.status === 'maintenance' || n.status === 'blackout')) {
    return 'maintenance'
  }

  return 'available'
}

const STATUS_STYLES: Record<BedStatus, string> = {
  available:    'bg-success/10 border-success/40 text-success hover:bg-success/20 cursor-pointer',
  selected:     'bg-brown border-brown text-cream shadow-float cursor-pointer',
  booked:       'bg-sand/60 border-sand text-charcoal/30 cursor-not-allowed',
  maintenance:  'bg-sand/40 border-sand text-charcoal/30 cursor-not-allowed',
  blackout:     'bg-sand/40 border-sand text-charcoal/30 cursor-not-allowed',
  'wrong-gender': 'bg-sand/30 border-sand/50 text-charcoal/20 cursor-not-allowed opacity-50',
}

const STATUS_LABEL: Record<BedStatus, string> = {
  available:    'Available',
  selected:     'Selected',
  booked:       'Booked',
  maintenance:  'Maintenance',
  blackout:     'Unavailable',
  'wrong-gender': 'Wrong gender',
}

export function BedSeatMap({
  beds,
  availability,
  selectedBedIds,
  guestGender,
  checkIn,
  checkOut,
  onToggleBed,
  className,
}: BedSeatMapProps) {
  const t = useTranslations('rooms')

  const maleBeds = beds.filter((b) => b.gender === 'male')
  const femaleBeds = beds.filter((b) => b.gender === 'female')

  function renderBedGroup(group: BedOption[], roomLabel: string) {
    return (
      <div>
        <p className="text-xs font-body font-medium text-charcoal/50 uppercase tracking-wider mb-3">
          {roomLabel}
        </p>
        <div className="grid grid-cols-4 gap-2">
          {group.map((bed) => {
            const status = resolveBedStatus(
              bed.id,
              bed.gender,
              guestGender,
              availability,
              checkIn,
              checkOut,
              selectedBedIds
            )
            const isClickable = status === 'available' || status === 'selected'

            return (
              <TooltipProvider key={bed.id} delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      disabled={!isClickable}
                      onClick={() => isClickable && onToggleBed(bed.id)}
                      aria-label={`${t('bedLabel', { label: bed.label })} — ${STATUS_LABEL[status]}`}
                      aria-pressed={status === 'selected'}
                      className={cn(
                        'flex flex-col items-center justify-center rounded-xl border-2 p-3 gap-1',
                        'transition-all duration-fast text-center',
                        STATUS_STYLES[status]
                      )}
                    >
                      <span className="text-lg font-display leading-none">{bed.label}</span>
                      <span className="text-[10px] font-body leading-none opacity-80">
                        {t('bedLabel', { label: bed.label })}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{STATUS_LABEL[status]}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-8', className)}>
      {renderBedGroup(maleBeds, t('maleDorm') ?? 'Male Dorm')}
      {renderBedGroup(femaleBeds, t('femaleDorm') ?? 'Female Dorm')}

      {/* Legend — spans both dorm columns on desktop */}
      <div className="lg:col-span-2 flex flex-wrap gap-3 pt-2 border-t border-sand">
        {([
          ['available', 'Available'],
          ['selected', 'Selected'],
          ['booked', 'Booked'],
        ] as const).map(([status, label]) => (
          <div key={status} className="flex items-center gap-1.5 text-xs font-body text-charcoal/50">
            <div
              className={cn(
                'h-3 w-3 rounded border',
                status === 'available' && 'bg-success/20 border-success/40',
                status === 'selected' && 'bg-brown border-brown',
                status === 'booked' && 'bg-sand/60 border-sand',
              )}
            />
            {label}
          </div>
        ))}
      </div>
    </div>
  )
}

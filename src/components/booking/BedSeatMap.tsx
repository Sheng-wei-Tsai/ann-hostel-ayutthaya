'use client'

// BedSeatMap — interactive bed selection grid.
// Shows all 8 beds (4 male + 4 female) with live availability status.
// Gender invariant enforced visually: only beds matching the guest gender are selectable.

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Lock, Ban, Wrench } from 'lucide-react'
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
  available:    'border-charcoal/20 text-charcoal hover:border-brown hover:text-brown cursor-pointer',
  selected:     'border-brown bg-brown text-cream cursor-pointer',
  booked:       'border-charcoal/10 text-charcoal/25 cursor-not-allowed',
  maintenance:  'border-charcoal/10 text-charcoal/25 cursor-not-allowed',
  blackout:     'border-charcoal/10 text-charcoal/25 cursor-not-allowed',
  'wrong-gender': 'border-charcoal/5 text-charcoal/15 cursor-not-allowed',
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

  function renderBedGroup(group: BedOption[], roomLabel: string, roomNumeral: string) {
    return (
      <div>
        <div className="flex items-baseline justify-between mb-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/50">
            {roomLabel}
          </p>
          <span className="font-display text-xs lowercase text-charcoal/30 tabular-nums">— {roomNumeral}</span>
        </div>
        <div className="grid grid-cols-4 gap-px bg-charcoal/10">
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
                        'relative aspect-square flex flex-col items-center justify-center bg-cream border',
                        'transition-colors duration-fast',
                        STATUS_STYLES[status]
                      )}
                    >
                      {(status === 'booked' || status === 'wrong-gender' || status === 'maintenance' || status === 'blackout') && (
                        <span
                          aria-hidden="true"
                          className="absolute top-2 right-2 opacity-60"
                        >
                          {status === 'booked' && <Lock size={10} strokeWidth={1.25} />}
                          {status === 'wrong-gender' && <Ban size={10} strokeWidth={1.25} />}
                          {(status === 'maintenance' || status === 'blackout') && <Wrench size={10} strokeWidth={1.25} />}
                        </span>
                      )}
                      <span className="font-mono text-2xl font-light leading-none tabular-nums">{bed.label}</span>
                      <span className="mt-2 font-mono text-[9px] uppercase tracking-wider opacity-60">
                        bed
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
    <div className={cn('space-y-10 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-10', className)}>
      {renderBedGroup(maleBeds, t('maleDorm') ?? 'Male Dorm', 'i')}
      {renderBedGroup(femaleBeds, t('femaleDorm') ?? 'Female Dorm', 'ii')}

      {/* Legend */}
      <div className="lg:col-span-2 pt-6 border-t border-charcoal/10 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-wider text-charcoal/50">
        <span className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-2 w-2 border border-charcoal/30" />
          {t('available')}
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="inline-block h-2 w-2 bg-brown" />
          {t('selected')}
        </span>
        <span className="flex items-center gap-2 text-charcoal/30">
          <Lock size={9} strokeWidth={1.25} aria-hidden />
          {t('booked')}
        </span>
        <span className="flex items-center gap-2 text-charcoal/30">
          <Wrench size={9} strokeWidth={1.25} aria-hidden />
          {t('unavailable')}
        </span>
      </div>
    </div>
  )
}

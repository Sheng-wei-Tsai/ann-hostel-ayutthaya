import { KranokDivider } from '@/components/brand/KranokDivider'

interface ItineraryDayHeaderProps {
  label: string
  stopCount: number
  totalMins: number
  dayIndex: number
  totalDays: number
  minutesLabel: string
  stopsLabel: string
}

export function ItineraryDayHeader({
  label,
  stopCount,
  totalMins,
  dayIndex,
  totalDays,
  minutesLabel,
  stopsLabel,
}: ItineraryDayHeaderProps) {
  const hours = Math.floor(totalMins / 60)
  const mins = totalMins % 60

  const duration = hours > 0
    ? `${hours}h${mins > 0 ? ` ${mins}m` : ''}`
    : `${mins}m`

  return (
    <div>
      {dayIndex > 0 && <KranokDivider className="py-8" />}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
        <div>
          {totalDays > 1 && (
            <p className="font-body text-xs uppercase tracking-widest text-gold/70 mb-2">
              Day {dayIndex + 1}
            </p>
          )}
          <h2 className="font-display text-2xl md:text-3xl text-brown leading-tight">
            {label}
          </h2>
        </div>
        <div className="flex items-center gap-4 text-xs font-body text-charcoal/40 shrink-0">
          <span>{stopCount} {stopsLabel}</span>
          <span className="w-px h-3 bg-charcoal/20" />
          <span>{duration} {minutesLabel}</span>
        </div>
      </div>
    </div>
  )
}

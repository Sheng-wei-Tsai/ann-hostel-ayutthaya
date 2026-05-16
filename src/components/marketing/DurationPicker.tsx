'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import type { ItineraryDuration } from '@/lib/itineraries'

interface DurationPickerProps {
  current: ItineraryDuration
  labels: Record<ItineraryDuration, string>
}

const DURATIONS: ItineraryDuration[] = ['3hr', '6hr', '1d', '2d', '3d']

export function DurationPicker({ current, labels }: DurationPickerProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  function select(d: ItineraryDuration) {
    const params = new URLSearchParams(searchParams.toString())
    params.set('duration', d)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div
      role="tablist"
      aria-label="Stay duration"
      className="flex flex-wrap gap-2 justify-center"
    >
      {DURATIONS.map((d) => {
        const active = d === current
        return (
          <button
            key={d}
            role="tab"
            aria-selected={active}
            onClick={() => select(d)}
            className={cn(
              'font-body text-sm px-5 py-2.5 rounded-full border transition-all duration-fast card-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2',
              active
                ? 'bg-brown text-cream border-brown shadow-float'
                : 'bg-transparent text-charcoal/70 border-sand hover:bg-sand/40 hover:border-sand/70',
            )}
          >
            {labels[d]}
          </button>
        )
      })}
    </div>
  )
}

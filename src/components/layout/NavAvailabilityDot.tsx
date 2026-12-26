'use client'

import { useMemo } from 'react'
import { useAvailabilityStream } from '@/lib/hooks/useAvailabilityStream'
import { cn } from '@/lib/utils'

import { bangkokDate } from '@/lib/stay-window'

export function NavAvailabilityDot() {
  const from = useMemo(() => bangkokDate(), [])
  const to = useMemo(() => bangkokDate(new Date(Date.now() + 7 * 86_400_000)), [])

  const { beds, connected } = useAvailabilityStream({ from, to })

  const hasAvailability = beds.some((b) => b.status === 'available')

  if (!connected) return null

  return (
    <span
      className={cn(
        'absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-cream',
        hasAvailability ? 'bg-gold' : 'bg-charcoal/30'
      )}
      aria-hidden="true"
    />
  )
}

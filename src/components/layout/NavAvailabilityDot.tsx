'use client'

import { useMemo } from 'react'
import { useAvailabilityStream } from '@/lib/hooks/useAvailabilityStream'
import { cn } from '@/lib/utils'

function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

function sevenDaysStr() {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return d.toISOString().slice(0, 10)
}

export function NavAvailabilityDot() {
  const from = useMemo(todayStr, [])
  const to = useMemo(sevenDaysStr, [])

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

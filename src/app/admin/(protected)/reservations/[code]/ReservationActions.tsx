'use client'

import { useTransition } from 'react'
import { Button } from '@/components/ui/button'
import type { Reservation } from '@db/schema'

export function ReservationActions({ reservation }: { reservation: Reservation }) {
  const [pending, startTransition] = useTransition()
  const { status, code } = reservation

  async function handleCheckin() {
    startTransition(async () => {
      const { updateReservationStatus } = await import('@/server/actions/updateReservationStatus')
      await updateReservationStatus({ code, status: 'checkedin' })
    })
  }

  async function handleCheckout() {
    startTransition(async () => {
      const { updateReservationStatus } = await import('@/server/actions/updateReservationStatus')
      await updateReservationStatus({ code, status: 'checkedout' })
    })
  }

  async function handleNoshow() {
    startTransition(async () => {
      const { updateReservationStatus } = await import('@/server/actions/updateReservationStatus')
      await updateReservationStatus({ code, status: 'noshow' })
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === 'confirmed' && (
        <>
          <Button size="sm" onClick={handleCheckin} disabled={pending}>
            {pending ? 'Updating…' : 'Check in'}
          </Button>
          <Button size="sm" variant="outline" onClick={handleNoshow} disabled={pending}>
            No-show
          </Button>
        </>
      )}
      {status === 'checkedin' && (
        <Button size="sm" onClick={handleCheckout} disabled={pending}>
          {pending ? 'Updating…' : 'Check out'}
        </Button>
      )}
      {['pending', 'confirmed'].includes(status) && (
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() => {
            if (confirm(`Cancel reservation ${code}?`)) {
              startTransition(async () => {
                const { cancelReservation } = await import('@/server/actions/cancelReservation')
                await cancelReservation(code, 'admin')
              })
            }
          }}
        >
          Cancel
        </Button>
      )}
      {!['confirmed', 'checkedin', 'pending'].includes(status) && (
        <p className="text-sm font-body text-charcoal/40">No actions available for this status.</p>
      )}
    </div>
  )
}

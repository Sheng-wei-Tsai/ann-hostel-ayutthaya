'use client'

import { useTransition, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Reservation } from '@db/schema'

export function ReservationActions({ reservation }: { reservation: Reservation }) {
  const [pending, startTransition] = useTransition()
  const { status, code } = reservation
  const [rejectReason, setRejectReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)

  async function handleApprove() {
    startTransition(async () => {
      const { approveReservation } = await import('@/server/actions/approveReservation')
      await approveReservation({ code })
    })
  }

  async function handleReject() {
    startTransition(async () => {
      const { rejectReservation } = await import('@/server/actions/rejectReservation')
      await rejectReservation({ code, reason: rejectReason || undefined })
      setShowRejectForm(false)
    })
  }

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
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === 'pending_owner_approval' && !showRejectForm && (
          <>
            <Button size="sm" className="bg-celadon/80 hover:bg-celadon text-charcoal" onClick={handleApprove} disabled={pending}>
              {pending ? 'Saving…' : '✓ Approve'}
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setShowRejectForm(true)} disabled={pending}>
              ✕ Reject
            </Button>
          </>
        )}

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

        {['pending', 'pending_owner_approval', 'confirmed'].includes(status) && !showRejectForm && (
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              if (confirm(`Cancel reservation ${code}?`)) {
                startTransition(async () => {
                  const { cancelReservation } = await import('@/server/actions/cancelReservation')
                  await cancelReservation(code)
                })
              }
            }}
          >
            Cancel
          </Button>
        )}

        {!['confirmed', 'checkedin', 'pending', 'pending_owner_approval'].includes(status) && !showRejectForm && (
          <p className="text-sm font-body text-charcoal/40">No actions available for this status.</p>
        )}
      </div>

      {/* Inline reject reason form */}
      {showRejectForm && (
        <div className="rounded-xl border border-error/30 bg-error/5 p-4 space-y-3">
          <p className="text-sm font-body text-charcoal/70">Rejection reason (optional — sent to guest):</p>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Fully booked for those dates"
            rows={2}
            className="w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown resize-none"
          />
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" onClick={handleReject} disabled={pending}>
              {pending ? 'Saving…' : 'Confirm rejection'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowRejectForm(false)} disabled={pending}>
              Back
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

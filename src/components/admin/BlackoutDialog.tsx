'use client'

import { useActionState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createBlackout } from '@/server/actions/createBlackout'

interface Props {
  bedId: number
  defaultDate: string
  onClose: () => void
}

export function BlackoutDialog({ bedId, defaultDate, onClose }: Props) {
  const [state, action, pending] = useActionState(createBlackout, null)

  if (state?.ok) {
    onClose()
    return null
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Blackout</DialogTitle>
        </DialogHeader>
        <form action={action} className="space-y-4">
          <input type="hidden" name="bedId" value={bedId} />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="startsOn">Starts on</Label>
              <Input
                id="startsOn"
                type="date"
                name="startsOn"
                defaultValue={defaultDate}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endsOn">Ends on</Label>
              <Input
                id="endsOn"
                type="date"
                name="endsOn"
                defaultValue={defaultDate}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason (optional)</Label>
            <Input id="reason" name="reason" placeholder="Maintenance, owner stay…" />
          </div>
          {state?.error && (
            <p className="text-xs text-error font-body">{state.error}</p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving…' : 'Save blackout'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

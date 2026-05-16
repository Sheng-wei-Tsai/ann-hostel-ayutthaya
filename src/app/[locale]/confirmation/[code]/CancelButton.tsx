'use client'

import { useActionState } from 'react'
import { cancelReservation } from '@/server/actions/cancelReservation'
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

interface CancelButtonProps {
  code: string
  cancelLabel: string
  confirmLabel: string
  titleLabel: string
  keepLabel: string
  confirmButtonLabel: string
  tooLateLabel: string
}

export function CancelButton({
  code,
  cancelLabel,
  confirmLabel,
  titleLabel,
  keepLabel,
  confirmButtonLabel,
  tooLateLabel,
}: CancelButtonProps) {
  const [state, formAction, pending] = useActionState(
    async () => cancelReservation(code),
    null
  )

  const errorMsg = state && !state.ok ? state.error : null
  const tooLate = state && !state.ok && (state as { tooLate?: boolean }).tooLate

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="md" className="w-full">
          {cancelLabel}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titleLabel}</AlertDialogTitle>
          <AlertDialogDescription>
            {tooLate ? tooLateLabel : confirmLabel}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {errorMsg && !tooLate && (
          <p className="text-sm text-error px-1">{errorMsg}</p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel>{keepLabel}</AlertDialogCancel>
          {!tooLate && (
            <form action={formAction}>
              <AlertDialogAction
                type="submit"
                disabled={pending}
                className="bg-error hover:bg-error/90 border-0"
              >
                {confirmButtonLabel}
              </AlertDialogAction>
            </form>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

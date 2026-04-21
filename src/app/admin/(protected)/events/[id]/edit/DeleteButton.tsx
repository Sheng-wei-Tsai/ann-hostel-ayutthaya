'use client'

import { useActionState } from 'react'

type ActionResult = { ok: boolean; error?: string }

export function DeleteButton({
  id,
  action,
}: {
  id: number
  action: (prev: unknown, formData: FormData) => Promise<ActionResult>
}) {
  const initialState: ActionResult = { ok: false }
  const [state, formAction, isPending] = useActionState(action, initialState)

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm('Delete this event? This cannot be undone.')) {
          e.preventDefault()
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      {state.error && (
        <p className="text-xs text-terracotta mb-2">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="px-4 py-2 rounded-lg border border-terracotta/30 text-sm font-body text-terracotta hover:bg-terracotta/5 transition-colors disabled:opacity-50"
      >
        {isPending ? 'Deleting…' : 'Delete Event'}
      </button>
    </form>
  )
}

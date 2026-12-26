'use client'

import messages from '../../../../messages/en.json'
import { useActionState } from 'react'
import { sendMagicLink } from '@/server/actions/sendMagicLink'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Mail, CheckCircle } from 'lucide-react'

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, null)

  if (state?.ok) {
    return (
      <div className="text-center p-8 rounded-2xl bg-cream border border-sand/50 shadow-card">
        <CheckCircle size={40} className="text-celadon mx-auto mb-4" />
        <h2 className="font-display text-xl text-brown mb-2">Check your email</h2>
        <p className="font-body text-sm text-charcoal/60">
          {messages.adminLinkSent}
        </p>
      </div>
    )
  }

  return (
    <form
      action={action}
      className="p-8 rounded-2xl bg-cream border border-sand/50 shadow-card space-y-4"
    >
      <div className="relative">
        <label htmlFor="email" className="sr-only">Email address</label>
        <Mail
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40 pointer-events-none"
        />
        <Input
          id="email"
          type="email"
          name="email"
          placeholder="admin@example.com"
          required
          className="pl-9"
          error={!!state?.error}
        />
      </div>
      {state?.error && (
        <p className="text-xs font-body text-error">{state.error}</p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Sending…' : 'Send sign-in link'}
      </Button>
    </form>
  )
}

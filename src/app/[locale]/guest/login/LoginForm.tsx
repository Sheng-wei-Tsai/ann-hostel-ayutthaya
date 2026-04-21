'use client'

import { useActionState } from 'react'
import { sendGuestMagicLink } from '@/server/actions/sendGuestMagicLink'
import { Button } from '@/components/ui/button'
import { useTranslations } from 'next-intl'

const initialState: { ok: boolean; error?: string } = { ok: false }

export function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations('guest.login')
  const [state, action, pending] = useActionState(sendGuestMagicLink, initialState)

  if (state.ok) {
    return (
      <div className="text-center space-y-3">
        <div className="text-4xl" aria-hidden="true">📬</div>
        <h2 className="font-display text-xl text-brown">{t('linkSent')}</h2>
        <p className="font-body text-sm text-charcoal/60">{t('linkSentSubtitle')}</p>
      </div>
    )
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <div>
        <label htmlFor="email" className="block text-sm font-body font-medium text-charcoal/70 mb-1.5">
          {t('emailLabel')}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-xl border border-sand px-4 py-3 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30 bg-white"
        />
      </div>
      {state.error && (
        <p className="text-sm font-body text-error">{state.error}</p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? '…' : t('sendLink')}
      </Button>
    </form>
  )
}

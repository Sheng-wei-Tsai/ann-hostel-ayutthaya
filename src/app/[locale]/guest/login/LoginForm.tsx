'use client'

import { useActionState } from 'react'
import { sendGuestMagicLink } from '@/server/actions/sendGuestMagicLink'
import { useTranslations } from 'next-intl'
import { Mail, Loader2 } from 'lucide-react'

const initialState: { ok: boolean; error?: string } = { ok: false }

export function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations('guest.login')
  const [state, action, pending] = useActionState(sendGuestMagicLink, initialState)

  if (state.ok) {
    return (
      <div className="text-center space-y-4 py-2">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-gold/20 flex items-center justify-center">
            <Mail size={22} className="text-gold" strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>
        <h2 className="font-display text-2xl text-cream">{t('linkSent')}</h2>
        <p className="font-body text-sm text-cream/50 leading-relaxed">{t('linkSentSubtitle')}</p>
      </div>
    )
  }

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      <div>
        <label htmlFor="email" className="block text-xs font-body font-medium text-cream/50 uppercase tracking-wider mb-2">
          {t('emailLabel')}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          aria-required="true"
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-xl border border-cream/12 bg-cream/6 px-4 py-3 text-sm font-body text-cream placeholder:text-cream/25 focus:outline-none focus:ring-2 focus:ring-gold/30 transition-shadow"
        />
      </div>
      {state.error && (
        <p className="text-sm font-body text-error">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-primary w-full rounded-xl px-5 py-3 text-sm font-body font-medium flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {pending
          ? <><Loader2 size={14} className="animate-spin" aria-hidden="true" /> {t('sendLink')}</>
          : t('sendLink')
        }
      </button>
    </form>
  )
}

'use client'

import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface SubscribeCalendarBlockProps {
  webcalUrl: string
  httpsUrl: string
}

export function SubscribeCalendarBlock({ webcalUrl, httpsUrl }: SubscribeCalendarBlockProps) {
  const t = useTranslations('guest.profile.subscribe')
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(httpsUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: select the input
    }
  }

  return (
    <div className="mt-4 p-4 rounded-xl bg-sand/30 border border-sand space-y-3">
      {/* Apple Calendar */}
      <a
        href={webcalUrl}
        className="flex items-center gap-2 text-sm font-body font-medium text-brown hover:underline"
      >
        <CalendarDays size={14} aria-hidden="true" /> {t('apple')}
      </a>

      {/* Google Calendar */}
      <div>
        <p className="text-xs font-body text-charcoal/50 mb-1.5 flex items-center gap-1.5">
          <CalendarDays size={13} aria-hidden="true" /> {t('google')}
        </p>
        <div className="flex gap-2">
          <input
            readOnly
            value={httpsUrl}
            aria-label="Calendar subscription URL"
            className="flex-1 min-w-0 h-8 rounded-lg border border-sand bg-cream px-2 text-xs font-mono text-charcoal/70 focus:outline-none focus:ring-1 focus:ring-brown"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="shrink-0 h-8 px-3 rounded-lg border border-sand bg-cream text-xs font-body text-brown hover:bg-sand/50 transition-colors"
          >
            {copied ? t('copied') : t('copy')}
          </button>
        </div>
        <p className="text-[11px] font-body text-charcoal/40 mt-1.5">{t('googleHowTo')}</p>
      </div>
    </div>
  )
}

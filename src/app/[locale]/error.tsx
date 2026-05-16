'use client'

import { useEffect } from 'react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('errors')

  useEffect(() => {
    // Log to structured logger when available
    console.error('[locale-error]', error.message, error.digest)
  }, [error])

  return (
    <main className="min-h-[100dvh] flex items-center justify-center px-5 bg-cream">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="section-rule justify-center">
          <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
        </div>
        <h1 className="font-display text-4xl text-brown">{t('title')}</h1>
        <p className="font-body text-charcoal/55 leading-relaxed">{t('body')}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={reset} variant="primary" size="md">
            {t('retry')}
          </Button>
          <Button asChild variant="outline" size="md">
            <Link href="/">{t('home')}</Link>
          </Button>
        </div>
        {error.digest && (
          <p className="text-xs font-mono text-charcoal/30">ref: {error.digest}</p>
        )}
      </div>
    </main>
  )
}

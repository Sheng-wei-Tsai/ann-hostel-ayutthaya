'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

const CONSENT_COOKIE = 'cookie_consent'

function getConsent(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)cookie_consent=([^;]+)/)
  return match?.[1] ?? null
}

function setConsent(value: 'accepted' | 'rejected') {
  // 1-year expiry; SameSite=Lax so it survives navigations
  const maxAge = 60 * 60 * 24 * 365
  document.cookie = `${CONSENT_COOKIE}=${value}; max-age=${maxAge}; path=/; SameSite=Lax`
}

interface CookieConsentBannerProps {
  locale: string
}

export function CookieConsentBanner({ locale }: CookieConsentBannerProps) {
  const t = useTranslations('cookieBanner')
  const [visible, setVisible] = useState(false)
  const bannerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (getConsent() === null) setVisible(true)
  }, [])

  // Publish the banner's height so the page can keep content, focused controls and
  // other fixed bars clear of it (see --consent-height in globals.css).
  useEffect(() => {
    const banner = bannerRef.current
    if (!visible || !banner) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => {
      root.style.setProperty('--consent-height', `${banner.offsetHeight}px`)
    })
    observer.observe(banner)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--consent-height')
    }
  }, [visible])

  if (!visible) return null

  function handleAccept() {
    setConsent('accepted')
    setVisible(false)
    // Notify GA component via storage event (same-tab)
    window.dispatchEvent(new Event('cookie-consent-changed'))
  }

  function handleReject() {
    setConsent('rejected')
    setVisible(false)
    window.dispatchEvent(new Event('cookie-consent-changed'))
  }

  return (
    <div
      ref={bannerRef}
      role="dialog"
      aria-label={t('title')}
      className="fixed bottom-0 inset-x-0 z-50 bg-charcoal/95 text-cream backdrop-blur-sm border-t border-cream/10 px-4 py-4 sm:py-5"
    >
      <div className="max-w-content mx-auto flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-1 text-sm leading-relaxed text-cream/80">
          <span className="font-semibold text-cream mr-1">{t('title')}.</span>
          {t('body')}{' '}
          <Link
            href={`/${locale}/cookies`}
            className="underline text-cream hover:text-white transition-colors ml-1"
          >
            {t('learnMore')}
          </Link>
        </div>
        <div className="flex gap-3 shrink-0">
          <button
            onClick={handleReject}
            className="text-sm px-4 py-2 rounded-md border border-cream/20 text-cream/85 hover:text-cream hover:border-cream/40 transition-colors"
          >
            {t('reject')}
          </button>
          <button
            onClick={handleAccept}
            className="text-sm px-4 py-2 rounded-md bg-cream text-charcoal font-medium hover:bg-sand transition-colors"
          >
            {t('accept')}
          </button>
        </div>
      </div>
    </div>
  )
}

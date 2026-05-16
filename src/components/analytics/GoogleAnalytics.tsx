'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'

interface GoogleAnalyticsProps {
  measurementId: string
  nonce?: string
}

function hasAnalyticsConsent(): boolean {
  if (typeof document === 'undefined') return false
  const match = document.cookie.match(/(?:^|;\s*)cookie_consent=([^;]+)/)
  return match?.[1] === 'accepted'
}

export function GoogleAnalytics({ measurementId, nonce }: GoogleAnalyticsProps) {
  const [consented, setConsented] = useState(false)

  useEffect(() => {
    setConsented(hasAnalyticsConsent())

    function handleChange() {
      setConsented(hasAnalyticsConsent())
    }
    window.addEventListener('cookie-consent-changed', handleChange)
    return () => window.removeEventListener('cookie-consent-changed', handleChange)
  }, [])

  if (!consented) return null

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
        nonce={nonce}
      />
      <Script id="ga-init" strategy="afterInteractive" nonce={nonce}>
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${measurementId}', { anonymize_ip: true });
        `}
      </Script>
    </>
  )
}

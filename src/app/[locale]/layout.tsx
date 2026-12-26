import { Fragment } from 'react'
import { hostel } from '@/lib/hostel'
import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { Playfair_Display, DM_Sans, JetBrains_Mono, Bai_Jamjuree, IBM_Plex_Sans_Thai_Looped, Noto_Serif_SC, Noto_Sans_SC, Noto_Serif_TC, Noto_Sans_TC } from 'next/font/google'
import { routing, isValidLocale } from '@/lib/i18n'
import { SiteNav } from '@/components/layout/SiteNav'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SkipToContent } from '@/components/layout/SkipToContent'
import { CookieConsentBanner } from '@/components/legal/CookieConsentBanner'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import { getGuestSession } from '@/server/guest-auth'
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister'
import { env } from '@/lib/env'
import '@/styles/globals.css'

// ─── Font definitions ─────────────────────────────────────────────────────────

// Playfair Display Black — closest freely-available match to UNIT2 Stencil (logo)
const playfairDisplay = Playfair_Display({
  weight: ['400', '700', '900'],
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
  style: ['normal', 'italic'],
})

// DM Sans — clean geometric sans matching Ayutthaya Sans's Light/Medium character
const dmSans = DM_Sans({
  weight: ['300', '400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
})

const baiJamjuree = Bai_Jamjuree({
  weight: ['400', '600'],
  subsets: ['thai', 'latin'],
  variable: '--font-bai-jamjuree',
  display: 'swap',
})

const ibmPlexSansThai = IBM_Plex_Sans_Thai_Looped({
  weight: ['300', '400', '600'],
  subsets: ['thai'],
  variable: '--font-ibm-plex-thai',
  display: 'swap',
})

const notoSerifSC = Noto_Serif_SC({
  weight: ['400', '600'],
  variable: '--font-noto-serif-sc',
  display: 'swap',
  // CJK fonts ship in many unicode-range splits — preloading is unsupported
  preload: false,
})

const notoSansSC = Noto_Sans_SC({
  weight: ['400', '600'],
  variable: '--font-noto-sans-sc',
  display: 'swap',
  preload: false,
})

const notoSerifTC = Noto_Serif_TC({
  weight: ['400', '600'],
  variable: '--font-noto-serif-tc',
  display: 'swap',
  preload: false,
})

const notoSansTC = Noto_Sans_TC({
  weight: ['400', '600'],
  variable: '--font-noto-sans-tc',
  display: 'swap',
  preload: false,
})

// ─── Locale → html lang attribute ────────────────────────────────────────────

const localeLangMap: Record<string, string> = {
  en: 'en',
  th: 'th',
  zh: 'zh-Hans',
  'zh-TW': 'zh-Hant',
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'home.hero' })
  const path = (await headers()).get('x-site-path') ?? `/${locale}`
  const suffix = path.replace(/^\/(en|th|zh)(?=\/|$)/, '')
  const privatePage = /^\/(guest|confirmation)(\/|$)/.test(suffix)

  return {
    title: {
      template: `%s | ${hostel.name}`,
      default: `UNIT 2 — ${t('tagline')}`,
    },
    description: t('subheadline'),
    ...(privatePage && { robots: { index: false, follow: false } }),
    alternates: privatePage ? null : {
      canonical: `/${locale}${suffix}`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [
          localeLangMap[l] ?? l,
          `/${l}${suffix}`,
        ])
      ),
    },
  }
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

// ─── Layout ───────────────────────────────────────────────────────────────────

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  if (!isValidLocale(locale)) notFound()

  const [messages, guestSession, headerStore] = await Promise.all([
    getMessages(),
    getGuestSession().catch(() => null),
    headers(),
  ])

  const nonce = headerStore.get('x-nonce') ?? ''

  const fontVariables = [
    playfairDisplay.variable,
    dmSans.variable,
    jetbrainsMono.variable,
    baiJamjuree.variable,
    ibmPlexSansThai.variable,
    notoSerifSC.variable,
    notoSansSC.variable,
    notoSerifTC.variable,
    notoSansTC.variable,
  ].join(' ')

  const gaMeasurementId = env.NEXT_PUBLIC_GA_MEASUREMENT_ID

  return (
    <html lang={localeLangMap[locale] ?? locale} className={fontVariables} nonce={nonce}>
      <body>
        <NextIntlClientProvider messages={messages}>
          <SkipToContent locale={locale} />
          <SiteNav locale={locale} guestSession={guestSession} />
          <div id="main-content" className="pt-16 lg:pt-20">
            {/* `children` is a lazy server payload. If it suspends directly under a
                host element, React replays that element with its hydration cursor
                already inside it and reports #418. A keyed Fragment suspends instead. */}
            <Fragment key="page">{children}</Fragment>
          </div>
          <SiteFooter locale={locale} />
          <CookieConsentBanner locale={locale} />
          {gaMeasurementId && <GoogleAnalytics measurementId={gaMeasurementId} nonce={nonce} />}
          <ServiceWorkerRegister />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}

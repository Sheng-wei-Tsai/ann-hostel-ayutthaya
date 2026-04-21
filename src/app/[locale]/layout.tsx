import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { DM_Serif_Display, Inter, JetBrains_Mono, Bai_Jamjuree, IBM_Plex_Sans_Thai_Looped, Noto_Serif_SC, Noto_Sans_SC } from 'next/font/google'
import { routing, isValidLocale } from '@/lib/i18n'
import { SiteNav } from '@/components/layout/SiteNav'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { getGuestSession } from '@/server/guest-auth'
import '@/styles/globals.css'

// ─── Font definitions ─────────────────────────────────────────────────────────

const dmSerifDisplay = DM_Serif_Display({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-dm-serif',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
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

// ─── Locale → html lang attribute ────────────────────────────────────────────

const localeLangMap: Record<string, string> = {
  en: 'en',
  th: 'th',
  zh: 'zh-Hans',
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'home.hero' })

  return {
    title: {
      template: '%s | UNIT 2 Hostel Ayutthaya',
      default: `UNIT 2 — ${t('tagline')}`,
    },
    description: t('subheadline'),
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [
          localeLangMap[l] ?? l,
          `/${l}`,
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

  const messages = await getMessages()
  const guestSession = await getGuestSession().catch(() => null)

  const fontVariables = [
    dmSerifDisplay.variable,
    inter.variable,
    jetbrainsMono.variable,
    baiJamjuree.variable,
    ibmPlexSansThai.variable,
    notoSerifSC.variable,
    notoSansSC.variable,
  ].join(' ')

  return (
    <html lang={localeLangMap[locale] ?? locale} className={fontVariables}>
      <body>
        <NextIntlClientProvider messages={messages}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-cream focus:px-4 focus:py-2 focus:text-sm focus:font-body focus:text-brown focus:shadow-card focus:ring-2 focus:ring-gold/60 focus:outline-none"
          >
            Skip to main content
          </a>
          <SiteNav locale={locale} guestSession={guestSession} />
          <div id="main-content" className="pt-16 lg:pt-20">{children}</div>
          <SiteFooter locale={locale} />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}

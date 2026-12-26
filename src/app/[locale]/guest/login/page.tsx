import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { cn } from '@/lib/utils'
import { LoginForm } from './LoginForm'
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { getGoogleOAuthConfig } from '@/lib/google-oauth'
import { hostel } from '@/lib/hostel'
import { emailConfigured } from '@/lib/resend'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'guest.login' })
  return { title: t('title') }
}

export default async function GuestLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'guest.login' })
  const tNav = await getTranslations({ locale, namespace: 'nav' })
  const googleEnabled = getGoogleOAuthConfig() !== null
  const emailEnabled = emailConfigured()

  return (
    <main className="min-h-[100dvh] bg-charcoal flex items-center justify-center px-5 py-16 relative overflow-hidden">
      {/* Temple silhouette watermark */}
      <div className="absolute inset-x-0 bottom-0 h-[45vh] overflow-hidden pointer-events-none opacity-[0.045]" aria-hidden="true">
        <svg viewBox="0 0 1440 400" className="absolute bottom-0 w-full" fill="currentColor" preserveAspectRatio="xMidYMax slice">
          <path d="M0,400 L0,280 Q80,210 160,250 Q200,270 240,220 L260,140 L280,220 Q320,270 360,250 Q400,220 420,180 L440,100 L460,180 Q480,220 520,200 Q560,180 580,150 L600,80 L620,150 Q640,180 680,165 Q720,150 740,125 L760,60 L780,125 Q800,150 840,135 Q880,120 900,105 L920,48 L940,105 Q960,135 1000,120 Q1040,105 1060,95 L1080,38 L1100,95 Q1120,125 1160,108 Q1200,92 1220,108 L1240,145 Q1260,180 1300,160 Q1340,140 1360,158 L1380,192 Q1410,225 1440,208 L1440,400 Z" />
        </svg>
      </div>

      {/* Warm radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 60% at 50% 80%, rgba(200,155,74,0.07) 0%, transparent 65%)' }}
      />

      <div className="relative w-full max-w-sm">
        {/* Eyebrow */}
        <p className="eyebrow text-gold/45 text-center mb-5">UNIT 2 · AYUTTHAYA</p>

        {/* Title */}
        <h1 className="font-display text-4xl md:text-5xl text-cream text-center mb-2 text-balance">
          {t('title')}
        </h1>
        <p className="font-body text-sm text-cream/85 text-center mb-8 leading-relaxed">
          {emailEnabled ? t('subtitle') : t('emailUnavailable')}
        </p>

        {/* Gold rule divider */}
        <div className="section-rule mb-8">
          <div className="w-1 h-1 rounded-full bg-gold/50" />
        </div>

        {/* Form card */}
        <div className="rounded-2xl border border-cream/[0.08] bg-cream/[0.04] backdrop-blur-sm p-7">
          {googleEnabled && (
            <>
              <GoogleSignInButton label={t('continueWithGoogle')} locale={locale} />
              {emailEnabled && (
                <div className="flex items-center gap-3 my-5">
                  <span className="h-px flex-1 bg-cream/10" />
                  <span className="text-xs font-body uppercase tracking-wider text-cream/85">{t('or')}</span>
                  <span className="h-px flex-1 bg-cream/10" />
                </div>
              )}
            </>
          )}
          {emailEnabled ? (
            <LoginForm locale={locale} />
          ) : (
            <div className={cn('text-center font-body text-sm text-cream/85 space-y-3', googleEnabled && 'mt-5')}>
              <p className="leading-relaxed">{t('emailUnavailableHelp')}</p>
              <p>
                <a href={hostel.whatsapp} target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline underline-offset-4 hover:text-cream">
                  {tNav('socialWhatsapp')}
                </a>
              </p>
              <p>
                <a href={hostel.tel} className="inline-block py-1 underline underline-offset-4 hover:text-cream">
                  {hostel.phone}
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

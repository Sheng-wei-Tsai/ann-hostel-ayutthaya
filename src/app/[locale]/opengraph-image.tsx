import { siteUrl } from '@/lib/site-url'
import { ImageResponse } from 'next/og'
import { getTranslations } from 'next-intl/server'

export const runtime = 'edge'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OgImage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'home.hero' })

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'flex-end',
          background: '#5A4A33',
          padding: '64px',
          position: 'relative',
        }}
      >
        {/* Background gradient */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse 80% 80% at 70% 20%, rgba(192,163,129,0.15) 0%, transparent 60%)',
          }}
        />

        {/* Gold rule */}
        <div
          style={{
            width: 48,
            height: 2,
            background: '#C0A381',
            marginBottom: 24,
            opacity: 0.7,
          }}
        />

        {/* UNIT 2 label */}
        <div
          style={{
            fontSize: 14,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#C0A381',
            fontFamily: 'serif',
            marginBottom: 16,
            opacity: 0.8,
          }}
        >
          UNIT 2 · AYUTTHAYA, THAILAND
        </div>

        {/* Headline */}
        <div
          style={{
            fontSize: 60,
            fontFamily: 'serif',
            color: '#FDF8EF',
            lineHeight: 1.1,
            marginBottom: 24,
            maxWidth: 800,
          }}
        >
          {t('headline')}
        </div>

        {/* Subline */}
        <div
          style={{
            fontSize: 22,
            fontFamily: 'sans-serif',
            color: 'rgba(253,248,239,0.6)',
            marginBottom: 40,
          }}
        >
          350 THB / night · Boutique Hostel · UNESCO World Heritage City
        </div>

        {/* URL pill */}
        <div
          style={{
            fontSize: 14,
            fontFamily: 'sans-serif',
            color: '#C0A381',
            letterSpacing: '0.08em',
            opacity: 0.7,
          }}
        >
          {new URL(siteUrl()).hostname}
        </div>
      </div>
    ),
    { ...size },
  )
}

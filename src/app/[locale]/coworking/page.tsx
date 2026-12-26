import { hostel } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Wifi, Monitor, Coffee, Volume2, Wind, Clock, Tv2, PenLine, Users } from 'lucide-react'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { COMMON_PHOTOS } from '@/lib/photos'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { cn } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'coworking' })
  return { title: t('title') }
}

const FEATURES = [
  { key: 'wifi',       Icon: Wifi    },
  { key: 'desk',       Icon: Monitor },
  { key: 'smarttv',    Icon: Tv2     },
  { key: 'whiteboard', Icon: PenLine },
  { key: 'coffee',     Icon: Coffee  },
  { key: 'quiet',      Icon: Volume2 },
  { key: 'ac',         Icon: Wind    },
] as const

function CoworkingContent() {
  const t = useTranslations('coworking')

  return (
    <main className="min-h-[100dvh]">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative bg-charcoal overflow-hidden min-h-[50vh] sm:min-h-[60vh] flex items-end">
        {/* Background photo with dark overlay */}
        <div className="absolute inset-0">
          <Image
            src={COMMON_PHOTOS.lockers}
            alt={t('title')}
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/80 to-charcoal/40" />
        </div>

        {/* Warm radial glow */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 60% 50% at 20% 100%, rgba(200,155,74,0.12) 0%, transparent 65%)' }} />

        <div className="relative max-w-content mx-auto px-5 pt-24 pb-12 sm:pt-28 sm:pb-16 w-full">
          <RevealOnScroll>
            <p className="eyebrow text-gold/50 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA</p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-tight mb-5 sm:mb-6 text-balance max-w-3xl">
              {t('featuredTitle')}
            </h1>
            <p className="font-body text-cream/45 text-base sm:text-lg max-w-xl leading-relaxed mb-8 sm:mb-10">
              {t('featuredSubtitle')}
            </p>

            {/* Hours + pricing pills */}
            <div className="flex flex-wrap gap-2.5 sm:gap-3">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-cream/10 bg-cream/[0.06] px-4 sm:px-5 py-2 sm:py-2.5">
                <Clock size={14} className="text-gold/60" strokeWidth={1.5} />
                <span className="font-body text-sm text-cream/60">
                  {t('hours')} &nbsp;·&nbsp; <span className="text-cream/35">{t('closed')}</span>
                </span>
              </div>
              <div className="inline-flex items-center gap-2.5 rounded-full border border-cream/10 bg-cream/[0.06] px-4 sm:px-5 py-2 sm:py-2.5">
                <Users size={14} className="text-gold/60" strokeWidth={1.5} />
                <span className="font-body text-sm text-cream/60">
                  {t('price')} &nbsp;·&nbsp; <span className="text-cream/35">{t('capacity')}</span>
                </span>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────── */}
      <section className="bg-cream py-16 sm:py-20 md:py-24 px-5">
        <div className="max-w-content mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-start">

            {/* Left: numbered feature list */}
            <RevealOnScroll>
              <div className="section-rule justify-start mb-4">
                <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
              </div>
              <h2 className="font-display text-3xl md:text-4xl text-brown mb-10 text-balance">
                {t('title')}
              </h2>

              <div className="space-y-0">
                {FEATURES.map(({ key, Icon }, i) => (
                  <div
                    key={key}
                    className={cn(
                      'flex items-center gap-5 py-5 group',
                      i < FEATURES.length - 1 && 'border-b border-sand/50'
                    )}
                  >
                    <span className="font-display text-xs text-gold/35 w-6 shrink-0 tabular-nums select-none">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <Icon
                      size={16}
                      className="text-gold/50 shrink-0 group-hover:text-gold/80 transition-colors duration-fast"
                      strokeWidth={1.5}
                    />
                    <span className="font-body text-base text-charcoal/70 group-hover:text-charcoal transition-colors duration-fast">
                      {t(`features.${key}`)}
                    </span>
                  </div>
                ))}
              </div>
            </RevealOnScroll>

            {/* Right: photo */}
            <RevealOnScroll delay={100}>
              <div className="relative aspect-[4/5] rounded-2xl overflow-hidden bg-sand shadow-float">
                <Image
                  src={COMMON_PHOTOS.lockers}
                  alt={t('title')}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover card-image-zoom"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/30 to-transparent" />
                {/* Floating hours card */}
                <div className="absolute bottom-5 left-5 right-5 bg-charcoal/80 backdrop-blur-sm rounded-xl px-5 py-4 border border-cream/10">
                  <p className="font-display text-lg text-cream">{t('hours')}</p>
                  <p className="font-body text-xs text-cream/40 mt-0.5">{t('closed')}</p>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      <KranokDivider />

      {/* ── CTA ──────────────────────────────────────────────────────── */}
      <RevealOnScroll>
        <section className="pb-24 px-5 text-center">
          <p className="font-body text-charcoal/50 mb-5">{t('ctaText')}</p>
          <a
            href={hostel.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-body font-medium"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
              <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.534 5.857L.057 23.43a.5.5 0 0 0 .614.614l5.573-1.477A11.943 11.943 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.784 9.784 0 0 1-5.031-1.387l-.36-.214-3.733.989.993-3.629-.236-.374A9.784 9.784 0 0 1 2.182 12C2.182 6.562 6.562 2.182 12 2.182S21.818 6.562 21.818 12 17.438 21.818 12 21.818z"/>
            </svg>
            {t('ctaPhone', { hostelPhone: hostel.phone })}
          </a>
        </section>
      </RevealOnScroll>
    </main>
  )
}

export default function CoworkingPage() {
  return <CoworkingContent />
}

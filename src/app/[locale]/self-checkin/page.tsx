import { hostel, hostelValues } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { MapPin, Key, KeyRound, BedDouble, Wifi, Phone } from 'lucide-react'
import { COMMON_PHOTOS, ROOM_PHOTOS } from '@/lib/photos'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { cn } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'selfCheckin' })
  return { title: t('title') }
}

const STEPS = [
  { key: 'step1' as const, icon: MapPin,    image: { src: COMMON_PHOTOS.exteriorHero,      alt: 'Exterior of UNIT 2 Hostel' } },
  { key: 'step2' as const, icon: Key,       image: { src: COMMON_PHOTOS.selfCheckinKeys,    alt: 'Self check-in key lockbox' } },
  { key: 'step3' as const, icon: KeyRound,  image: { src: COMMON_PHOTOS.selfCheckinKeys,    alt: 'Entering code on the lockbox' } },
  { key: 'step4' as const, icon: BedDouble, image: { src: ROOM_PHOTOS['male-dorm'].hero,    alt: 'Dormitory beds labeled A through D' } },
  { key: 'step5' as const, icon: Wifi,      image: { src: COMMON_PHOTOS.exterior[1],        alt: 'UNIT 2 Hostel entrance' } },
] as const

export default async function SelfCheckinPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  void locale
  return <SelfCheckinContent />
}

function SelfCheckinContent() {
  const facts = hostelValues(useLocale())
  const t = useTranslations('selfCheckin')

  return (
    <main className="min-h-[100dvh]">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative bg-charcoal overflow-hidden min-h-[50vh] sm:min-h-[55vh] flex items-end">
        <div className="absolute inset-0">
          <Image
            src={COMMON_PHOTOS.exteriorHero}
            alt="UNIT 2 Hostel exterior"
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/75 to-charcoal/30" />
        </div>

        {/* Warm radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 50% at 20% 100%, rgba(200,155,74,0.10) 0%, transparent 65%)' }}
        />

        <div className="relative max-w-content mx-auto px-5 pt-24 pb-12 sm:pt-28 sm:pb-16 w-full">
          <RevealOnScroll>
            <p className="eyebrow text-gold/50 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA</p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-tight mb-4 sm:mb-5 text-balance max-w-2xl">
              {t('title')}
            </h1>
            <p className="font-body text-cream/45 text-base sm:text-lg max-w-xl leading-relaxed mb-8 sm:mb-10">
              {t('subtitle')}
            </p>

            {/* Steps pill */}
            <div className="inline-flex items-center gap-3 rounded-full border border-cream/10 bg-cream/[0.06] px-4 sm:px-5 py-2 sm:py-2.5">
              <span className="font-display text-gold">{STEPS.length}</span>
              <span className="font-body text-sm text-cream/50">{t('stepsPill')}</span>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── Steps ────────────────────────────────────────────────────────── */}
      <section className="bg-cream px-5">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const isEven = i % 2 === 0

          return (
            <RevealOnScroll key={step.key} delay={i * 60}>
              <div className={cn(
                'max-w-content mx-auto py-12 sm:py-16 lg:py-20',
                i > 0 && 'border-t border-sand/40'
              )}>
                <div className={cn(
                  'flex flex-col lg:flex-row items-start lg:items-center gap-8 sm:gap-10 lg:gap-16',
                  !isEven && 'lg:flex-row-reverse'
                )}>
                  {/* Photo */}
                  <div className="w-full lg:flex-1 shrink-0">
                    <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-float group">
                      <Image
                        src={step.image.src}
                        alt={step.image.alt}
                        fill
                        sizes="(min-width: 1024px) 50vw, 100vw"
                        className="object-cover card-image-zoom"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-charcoal/25 to-transparent" />
                      {/* Step badge */}
                      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-charcoal/80 backdrop-blur-sm rounded-full px-3 sm:px-4 py-1 sm:py-1.5 border border-cream/10">
                        <span className="eyebrow text-gold/70">{t('stepLabel', { n: i + 1 })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Text */}
                  <div className="lg:flex-1 min-w-0">
                    <div className="flex items-baseline gap-4 sm:gap-5 mb-4 sm:mb-6">
                      <span className="font-display text-6xl sm:text-7xl md:text-8xl leading-none text-sand select-none tabular-nums">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <Icon size={18} className="text-gold/50 shrink-0 mb-1" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl md:text-4xl text-brown mb-4 text-balance">
                      {t(`${step.key}.title`)}
                    </h2>
                    <p className="font-body text-charcoal/65 leading-relaxed text-base">
                      {t(`${step.key}.body`, facts)}
                    </p>
                  </div>
                </div>
              </div>
            </RevealOnScroll>
          )
        })}
      </section>

      {/* ── Help strip ───────────────────────────────────────────────────── */}
      <section className="bg-charcoal px-5 py-12 sm:py-16">
        <RevealOnScroll>
          <div className="max-w-content mx-auto flex flex-col sm:flex-row items-start gap-6 sm:gap-7">
            <div className="w-12 h-12 rounded-full bg-gold/20 flex items-center justify-center shrink-0">
              <Phone size={20} className="text-gold" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-2xl text-cream mb-3">{t('needHelp')}</h3>
              <p className="font-body text-cream/50 leading-relaxed max-w-lg mb-6">{t('helpBody', facts)}</p>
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
                {t('whatsappCta')}
              </a>
            </div>
          </div>
        </RevealOnScroll>
      </section>
    </main>
  )
}

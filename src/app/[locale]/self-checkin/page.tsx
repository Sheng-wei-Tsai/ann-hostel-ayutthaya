import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { MapPin, Key, KeyRound, BedDouble, Wifi, Phone } from 'lucide-react'
import { COMMON_PHOTOS, ROOM_PHOTOS } from '@/lib/photos'
import { KranokDivider } from '@/components/brand/KranokDivider'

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
  {
    key: 'step1' as const,
    icon: MapPin,
    image: {
      src: COMMON_PHOTOS.exteriorHero,
      alt: 'Exterior of UNIT 2 Hostel',
    },
  },
  {
    key: 'step2' as const,
    icon: Key,
    image: {
      src: COMMON_PHOTOS.selfCheckinKeys,
      alt: 'Self check-in key lockbox',
    },
  },
  {
    key: 'step3' as const,
    icon: KeyRound,
    image: {
      src: COMMON_PHOTOS.selfCheckinKeys,
      alt: 'Entering code on the lockbox keypad',
    },
  },
  {
    key: 'step4' as const,
    icon: BedDouble,
    image: {
      src: ROOM_PHOTOS['male-dorm'].hero,
      alt: 'Hostel dormitory beds labeled A through D',
    },
  },
  {
    key: 'step5' as const,
    icon: Wifi,
    image: {
      src: COMMON_PHOTOS.exterior[1],
      alt: 'UNIT 2 Hostel entrance',
    },
  },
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
  const t = useTranslations('selfCheckin')

  return (
    <main className="min-h-screen bg-cream">
      {/* Header */}
      <div className="relative aspect-[21/7] bg-sand overflow-hidden">
        <Image
          src={COMMON_PHOTOS.exteriorHero}
          alt="UNIT 2 Hostel exterior"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 bg-gradient-to-t from-charcoal/60 via-charcoal/20 to-transparent">
          <h1 className="font-display text-3xl md:text-5xl text-cream mb-3">{t('title')}</h1>
          <p className="font-body text-cream/80 text-sm md:text-base max-w-xl">{t('subtitle')}</p>
        </div>
      </div>

      <div className="max-w-content mx-auto px-5 py-16 space-y-20">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const isEven = i % 2 === 0

          return (
            <div key={step.key}>
              <div
                className={`flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:gap-14 lg:items-center ${isEven ? '' : 'lg:[direction:rtl]'}`}
              >
                {/* Image */}
                <div className={`relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-card ${isEven ? '' : 'lg:[direction:ltr]'}`}>
                  <Image
                    src={step.image.src}
                    alt={step.image.alt}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>

                {/* Text */}
                <div className={`space-y-4 ${isEven ? '' : 'lg:[direction:ltr]'}`}>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-10 h-10 rounded-full bg-celadon/20 text-celadon shrink-0">
                      <Icon size={20} />
                    </span>
                    <span className="font-body text-xs text-charcoal/40 uppercase tracking-wider">
                      Step {i + 1}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl text-brown">
                    {t(`${step.key}.title`)}
                  </h2>
                  <p className="font-body text-charcoal/70 leading-relaxed">
                    {t(`${step.key}.body`)}
                  </p>
                </div>
              </div>

              {i < STEPS.length - 1 && (
                <div className="mt-16">
                  <KranokDivider />
                </div>
              )}
            </div>
          )
        })}

        {/* Help section */}
        <div className="rounded-2xl bg-white border border-sand shadow-card p-8 flex flex-col sm:flex-row items-start gap-5">
          <span className="flex items-center justify-center w-12 h-12 rounded-full bg-gold/20 text-gold shrink-0">
            <Phone size={22} />
          </span>
          <div>
            <h3 className="font-display text-xl text-brown mb-2">{t('needHelp')}</h3>
            <p className="font-body text-charcoal/70 text-sm leading-relaxed">{t('helpBody')}</p>
          </div>
        </div>
      </div>
    </main>
  )
}

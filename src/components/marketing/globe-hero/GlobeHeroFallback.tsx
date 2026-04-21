'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Logo } from '@/components/brand/Logo'
import { TempleWatermark } from '@/components/brand/TempleWatermark'
import { COMMON_PHOTOS } from '@/lib/photos'

export function GlobeHeroFallback() {
  const t = useTranslations('home.hero')

  return (
    <section className="relative min-h-screen overflow-hidden bg-cream">
      <div className="max-w-wide mx-auto min-h-screen lg:grid lg:grid-cols-2">
        {/* Text side */}
        <div className="relative z-10 flex flex-col items-center justify-center px-8 py-24 text-center lg:items-start lg:text-left lg:pl-16 xl:pl-24">
          <TempleWatermark />
          <Logo className="mb-8 w-32 md:w-44" />

          <p className="font-body text-sm uppercase tracking-[0.2em] text-brown/60 mb-4">
            {t('tagline')}
          </p>

          <h1 className="font-display text-4xl md:text-6xl xl:text-7xl text-brown leading-tight mb-6 max-w-3xl">
            {t('headline')}
          </h1>

          <p className="font-body text-base md:text-lg text-charcoal/70 mb-10 max-w-md">
            {t('subheadline')}
          </p>

          <a
            href="#availability"
            className="btn-primary inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-body font-medium"
          >
            {t('checkAvailability')}
          </a>

          <div className="mt-8 flex items-center gap-6 text-sm text-brown/50">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true">✓</span> {t('selfCheckin')}
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true">✓</span> {t('openDaily')}
            </span>
          </div>
        </div>

        {/* Photo side */}
        <div className="hidden lg:block relative">
          <Image
            src={COMMON_PHOTOS.exteriorHero}
            alt="UNIT 2 Hostel exterior — Ayutthaya"
            fill
            priority
            sizes="50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-cream/30 to-transparent" />
        </div>
      </div>
    </section>
  )
}

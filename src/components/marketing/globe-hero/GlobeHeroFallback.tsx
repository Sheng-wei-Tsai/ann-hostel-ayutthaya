'use client'

import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Logo } from '@/components/brand/Logo'
import { TempleWatermark } from '@/components/brand/TempleWatermark'
import { COMMON_PHOTOS } from '@/lib/photos'

export function GlobeHeroFallback() {
  const t = useTranslations('home.hero')

  return (
    <section className="relative min-h-[100dvh] overflow-hidden bg-cream">
      <div className="max-w-wide mx-auto min-h-[100dvh] lg:grid lg:grid-cols-[1.05fr_1fr]">
        {/* Text side */}
        <div className="relative z-10 flex flex-col justify-center px-8 py-24 lg:pl-16 xl:pl-24">
          <TempleWatermark />

          <div className="flex items-center gap-4 mb-10">
            <Logo className="w-24 md:w-28" />
            <div className="h-px flex-1 max-w-16 bg-charcoal/15" aria-hidden />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-charcoal/40">
              est. ayutthaya
            </span>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-charcoal/40 mb-8">
            {t('tagline')}
          </p>

          <h1 className="font-display text-5xl md:text-7xl xl:text-[8rem] lowercase text-brown leading-[0.92] tracking-tight mb-10 max-w-3xl">
            {t('headline').toLowerCase()}.
          </h1>

          <div className="flex items-center gap-4 mb-12">
            <div className="h-px w-12 bg-charcoal/25" aria-hidden />
            <p className="font-body text-sm md:text-base text-charcoal/60 max-w-md leading-relaxed">
              {t('subheadline')}
            </p>
          </div>

          <a
            href="#availability"
            className="group self-start inline-flex items-center gap-4 bg-brown text-cream px-8 py-4 hover:bg-charcoal transition-colors duration-200"
          >
            <span className="font-display text-base lowercase tracking-tight">
              {t('checkAvailability').toLowerCase()}
            </span>
            <span aria-hidden className="font-mono text-base text-cream/70 transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </a>

          <div className="mt-12 pt-6 border-t border-charcoal/10 flex items-center gap-8 font-mono text-[10px] uppercase tracking-[0.22em] text-charcoal/45">
            <span>※ {t('selfCheckin')}</span>
            <span>※ {t('openDaily')}</span>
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
          <div className="absolute inset-0 bg-gradient-to-r from-cream/20 to-transparent" />
          <div className="absolute top-8 right-8 z-10 flex items-center gap-3 backdrop-blur-sm px-3 py-2 border-t border-b border-cream/40">
            <span className="h-1.5 w-1.5 rounded-full bg-cream" aria-hidden />
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream">
              14.3549°N · 100.5565°E
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

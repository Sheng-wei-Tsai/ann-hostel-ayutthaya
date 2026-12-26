import { hostel, hostelValues } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useLocale, useTranslations } from 'next-intl'
import { MessageCircle, MessageSquare, Instagram, Mail, Facebook, MapPin, Clock, ArrowUpRight, Anchor, Landmark, Trees } from 'lucide-react'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'contact' })
  return { title: t('title') }
}

function ContactContent() {
  const facts = hostelValues(useLocale())
  const t = useTranslations('contact')

  const channels = [
    {
      key: 'whatsapp',
      Icon: MessageCircle,
      href: hostel.whatsapp,
      label: t('whatsapp'),
      value: hostel.phone,
      note: 'Fastest response',
      external: true,
      accent: 'group-hover:text-gold',
    },
    {
      key: 'line',
      Icon: MessageSquare,
      href: 'https://line.me/R/ti/p/@536nhgtd',
      label: t('line'),
      value: '@536nhgtd',
      note: 'Quick replies',
      external: true,
      accent: 'group-hover:text-celadon',
    },
    {
      key: 'facebook',
      Icon: Facebook,
      href: 'https://www.facebook.com/61586497850461',
      label: t('facebook'),
      value: 'Unit2 Hostel Ayutthaya',
      note: 'Updates & photos',
      external: true,
      accent: 'group-hover:text-gold',
    },
    {
      key: 'instagram',
      Icon: Instagram,
      href: 'https://www.instagram.com/unit2hostel.ayutthaya',
      label: t('instagram'),
      value: '@unit2hostel.ayutthaya',
      note: 'Photos & stories',
      external: true,
      accent: 'group-hover:text-terracotta',
    },
    {
      key: 'email',
      Icon: Mail,
      href: 'mailto:unittwo.ayu@gmail.com',
      label: t('email'),
      value: 'unittwo.ayu@gmail.com',
      note: 'Bookings & inquiries',
      external: false,
      accent: 'group-hover:text-celadon',
    },
  ]

  return (
    <main className="min-h-[100dvh] bg-charcoal">
      {/* Temple silhouette watermark */}
      <div className="absolute inset-x-0 top-0 h-[60vh] overflow-hidden pointer-events-none opacity-[0.04]" aria-hidden="true">
        <svg viewBox="0 0 1440 500" className="absolute bottom-0 w-full" fill="currentColor" preserveAspectRatio="xMidYMax slice">
          <path d="M0,500 L0,340 Q80,260 160,310 Q200,340 240,280 L260,180 L280,280 Q320,340 360,310 Q400,280 420,230 L440,130 L460,230 Q480,280 520,260 Q560,240 580,200 L600,120 L620,200 Q640,240 680,220 Q720,200 740,170 L760,90 L780,170 Q800,200 840,180 Q880,160 900,140 L920,70 L940,140 Q960,180 1000,160 Q1040,140 1060,120 L1080,50 L1100,120 Q1120,160 1160,140 Q1200,120 1220,140 L1240,180 Q1260,220 1300,200 Q1340,180 1360,200 L1380,240 Q1410,280 1440,260 L1440,500 Z" />
        </svg>
      </div>

      {/* Header */}
      <div className="relative max-w-content mx-auto px-5 pt-24 pb-12 sm:pt-28 sm:pb-20">
        <RevealOnScroll>
          <p className="eyebrow text-gold/50 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-tight mb-4 text-balance">
            {t('title')}
          </h1>
          <p className="font-body text-cream/85 text-base sm:text-lg max-w-md">
            {t('subtitle')}
          </p>
        </RevealOnScroll>
      </div>

      {/* Channel cards */}
      <div className="relative max-w-content mx-auto px-5 pb-12 sm:pb-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {channels.map(({ key, Icon, href, label, value, note, external, accent }, i) => (
            <RevealOnScroll key={key} delay={i * 80}>
              <a
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="group relative block rounded-2xl border border-cream/[0.08] bg-cream/[0.04] p-5 sm:p-7 hover:bg-cream/[0.08] hover:border-gold/30 transition-all duration-base overflow-hidden active:scale-[0.99]"
              >
                {/* Background glow on hover */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-slow pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 100%, rgba(200,155,74,0.06) 0%, transparent 70%)' }} />

                <div className="relative">
                  <div className="flex items-start justify-between mb-6 sm:mb-8">
                    <Icon size={24} className={`text-cream/85 transition-colors duration-fast ${accent}`} strokeWidth={1.5} />
                    <ArrowUpRight size={14} className="text-cream/85 group-hover:text-gold/50 transition-colors duration-fast" />
                  </div>

                  <p className="eyebrow text-cream/85 mb-2">{label}</p>
                  <p className="font-body font-medium text-cream/80 group-hover:text-cream transition-colors duration-fast mb-3 truncate">
                    {value}
                  </p>
                  <p className="text-xs font-body text-cream/85 group-hover:text-cream/85 transition-colors duration-fast">
                    {note}
                  </p>

                  {/* Bottom gold line — expands on hover */}
                  <div className="mt-6 h-px bg-gradient-to-r from-gold/0 via-gold/20 to-gold/0 scale-x-0 group-hover:scale-x-100 transition-transform duration-slow origin-left" />
                </div>
              </a>
            </RevealOnScroll>
          ))}
        </div>
      </div>

      {/* Find us — feature card + nearby landmarks */}
      <div className="relative max-w-content mx-auto px-5 pb-20 sm:pb-28">
        <RevealOnScroll>
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-4 sm:gap-5">
            {/* Address feature card */}
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block overflow-hidden rounded-2xl border border-cream/[0.08] bg-gradient-to-br from-cream/[0.06] via-cream/[0.03] to-transparent p-6 sm:p-8 hover:border-gold/30 transition-all duration-base active:scale-[0.995]"
            >
              {/* Decorative compass mark */}
              <svg
                viewBox="0 0 200 200"
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 text-gold/[0.06] group-hover:text-gold/[0.10] transition-colors duration-slow"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
              >
                <circle cx="100" cy="100" r="92" />
                <circle cx="100" cy="100" r="70" />
                <circle cx="100" cy="100" r="48" />
                <path d="M100 8 L100 192 M8 100 L192 100 M30 30 L170 170 M170 30 L30 170" strokeDasharray="2 4" />
                <path d="M100 20 L106 100 L100 110 L94 100 Z" fill="currentColor" stroke="none" opacity="0.6" />
              </svg>

              <div className="relative">
                <div className="flex items-start justify-between mb-6 sm:mb-8">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/30 bg-cream/[0.04] text-gold/70 group-hover:text-gold group-hover:border-gold/60 transition-colors duration-base">
                    <MapPin size={20} strokeWidth={1.5} />
                  </div>
                  <ArrowUpRight size={16} className="text-cream/85 group-hover:text-gold/60 transition-colors duration-fast" />
                </div>

                <p className="eyebrow text-gold/50 mb-3">{t('addressLabel')}</p>

                <p className="font-display text-2xl sm:text-3xl text-cream leading-tight mb-2 text-balance">
                  {t('soi', { hostelName: hostel.name })}
                </p>
                <p className="font-body text-sm text-cream/85 mb-6">
                  {t('address', facts)}
                </p>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 px-4 py-2 text-xs font-body font-medium tracking-[0.08em] uppercase text-gold/80 group-hover:text-cream group-hover:bg-gold/15 transition-colors duration-base">
                    {t('openInMaps')}
                    <ArrowUpRight size={12} />
                  </span>
                </div>

                {/* Hours sub-row */}
                <div className="mt-8 pt-6 border-t border-cream/[0.08] flex items-center gap-3 text-cream/85">
                  <Clock size={14} className="text-gold/45 shrink-0" />
                  <p className="text-xs font-body">{t('hours')}</p>
                </div>
              </div>
            </a>

            {/* Nearby landmarks */}
            <div className="rounded-2xl border border-cream/[0.08] bg-cream/[0.02] p-6 sm:p-8">
              <p className="eyebrow text-gold/50 mb-5">{t('nearbyLabel')}</p>

              <ul className="flex flex-col">
                {[
                  { Icon: Anchor, name: t('landmarkPier'), dist: t('landmarkPierDist') },
                  { Icon: Landmark, name: t('landmarkWat'), dist: t('landmarkWatDist') },
                  { Icon: Trees, name: t('landmarkPark'), dist: t('landmarkParkDist') },
                ].map(({ Icon, name, dist }, i, arr) => (
                  <li
                    key={name}
                    className={`flex items-center gap-4 py-4 ${i < arr.length - 1 ? 'border-b border-cream/[0.06]' : ''}`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream/[0.04] text-gold/60">
                      <Icon size={16} strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-display text-base sm:text-lg text-cream/85 leading-tight truncate">
                        {name}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] tracking-[0.08em] text-gold/70 bg-gold/[0.08] border border-gold/20 rounded-full px-3 py-1">
                      {dist}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </RevealOnScroll>
      </div>
    </main>
  )
}

const MAPS_URL = hostel.maps

export default function ContactPage() {
  return <ContactContent />
}

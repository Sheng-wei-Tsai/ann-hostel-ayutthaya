import { hostel, hostelValues } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useLocale, useTranslations } from 'next-intl'
import Image from 'next/image'
import { Phone, Mail, Instagram, ArrowRight, MessageCircle, MessageSquare, Facebook, MapPin, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { COMMON_PHOTOS } from '@/lib/photos'
import { Link } from '@/lib/i18n'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'about' })
  return { title: t('title') }
}

function AboutContent() {
  const facts = hostelValues(useLocale())
  const t = useTranslations('about')

  const stats = [
    { value: '8', label: t('stat1Label') },
    { value: '350', label: t('stat2Label') },
    { value: t('stat3Value'), label: t('stat3Label') },
    { value: t('stat4Value'), label: t('stat4Label') },
  ]

  const contacts = [
    {
      key: 'whatsapp',
      Icon: MessageCircle,
      href: hostel.whatsapp,
      label: t('contact.whatsappLabel'),
      value: t('contact.whatsappValue', facts),
      external: true,
    },
    {
      key: 'line',
      Icon: MessageSquare,
      href: 'https://line.me/R/ti/p/@536nhgtd',
      label: t('contact.lineLabel'),
      value: t('contact.lineValue'),
      external: true,
    },
    {
      key: 'facebook',
      Icon: Facebook,
      href: 'https://www.facebook.com/61586497850461',
      label: t('contact.facebookLabel'),
      value: t('contact.facebookValue'),
      external: true,
    },
    {
      key: 'instagram',
      Icon: Instagram,
      href: 'https://www.instagram.com/unit2hostel.ayutthaya',
      label: t('contact.instagramLabel'),
      value: t('contact.instagramValue'),
      external: true,
    },
    {
      key: 'phone',
      Icon: Phone,
      href: hostel.tel,
      label: t('contact.title'),
      value: t('contact.phone', facts),
      external: false,
    },
    {
      key: 'email',
      Icon: Mail,
      href: `mailto:${t('contact.email')}`,
      label: t('contact.emailLabel'),
      value: t('contact.email'),
      external: false,
    },
  ]

  return (
    <main className="min-h-[100dvh]">
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative bg-charcoal overflow-hidden">
        {/* Temple silhouette bg */}
        <div className="absolute inset-0 opacity-[0.06] pointer-events-none">
          <svg viewBox="0 0 1440 400" className="absolute bottom-0 w-full h-full" fill="currentColor" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <path d="M0,400 L0,280 Q60,220 120,260 Q160,290 200,240 L220,160 L240,240 Q280,290 320,260 Q360,240 380,190 L400,100 L420,190 Q440,240 480,220 Q520,200 540,160 L560,80 L580,160 Q600,200 640,180 Q680,160 700,130 L720,60 L740,130 Q760,160 800,140 Q840,120 860,100 L880,40 L900,100 Q920,140 960,120 Q1000,100 1020,80 L1040,30 L1060,80 Q1080,120 1120,100 Q1160,80 1180,100 L1200,140 Q1220,180 1260,160 Q1300,140 1320,160 L1340,200 Q1380,240 1440,220 L1440,400 Z" />
          </svg>
        </div>

        {/* Warm radial glow */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 80% at 30% 100%, rgba(200,155,74,0.10) 0%, transparent 65%)' }} />

        <div className="relative max-w-content mx-auto px-5 pt-24 pb-0 sm:pt-28">
          <RevealOnScroll>
            <div className="max-w-3xl">
              <p className="eyebrow text-gold/60 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA · THAILAND</p>
              <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-[1.05] mb-5 sm:mb-6 text-balance">
                {t('title')}
              </h1>
              <p className="font-body text-base sm:text-lg text-cream/50 max-w-xl leading-relaxed">
                {t('tagline')}
              </p>
            </div>
          </RevealOnScroll>

          {/* Stats strip — 2x2 grid mobile fixes broken right-border on row-end cells */}
          <RevealOnScroll delay={120}>
            <div className="mt-10 sm:mt-16 grid grid-cols-2 md:grid-cols-4 border-t border-cream/10">
              {stats.map(({ value, label }, i) => (
                <div
                  key={i}
                  className={cn(
                    'py-6 sm:py-8 pr-5 sm:pr-6',
                    'border-cream/10',
                    'md:border-r md:last:border-r-0',
                    i % 2 === 0 ? 'border-r' : '',
                    i < 2 ? 'border-b md:border-b-0' : '',
                  )}
                >
                  <div className="font-display text-3xl sm:text-4xl text-gold leading-none mb-1">{value}</div>
                  <div className="text-[11px] sm:text-xs font-body text-cream/40 uppercase tracking-widest">{label}</div>
                </div>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── Story ────────────────────────────────────────────────────── */}
      <section className="bg-cream py-16 sm:py-20 md:py-24 px-5">
        <div className="max-w-content mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <RevealOnScroll>
              <div>
                <div className="section-rule justify-start mb-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
                </div>
                <h2 className="font-display text-4xl md:text-5xl text-brown mb-8 leading-tight text-balance">
                  {t('storyTitle')}
                </h2>
                <p className="font-body text-charcoal/65 leading-relaxed text-lg">
                  {t('story')}
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delay={100}>
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-float">
                <Image
                  src={COMMON_PHOTOS.exteriorHero}
                  alt="UNIT 2 Hostel exterior"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover card-image-zoom"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/20 to-transparent" />
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* ── Pull-quote ───────────────────────────────────────────────── */}
      <section className="relative bg-charcoal overflow-hidden py-16 sm:py-20 md:py-24 px-5">
        <div className="absolute inset-0 pointer-events-none opacity-[0.05]">
          <svg viewBox="0 0 800 200" className="absolute top-0 right-0 w-1/2 h-full" fill="currentColor" aria-hidden="true">
            <circle cx="400" cy="100" r="300" />
          </svg>
        </div>
        <RevealOnScroll className="max-w-4xl mx-auto text-center relative">
          <div className="text-gold/30 font-display text-8xl leading-none mb-4 select-none" aria-hidden="true">&ldquo;</div>
          <blockquote className="font-display text-3xl md:text-5xl text-cream leading-tight text-balance -mt-8">
            {t('pullQuote')}
          </blockquote>
          <div className="mt-10 w-12 h-px bg-gold/40 mx-auto" />
          <p className="mt-4 eyebrow text-gold/40">UNIT 2 HOSTEL · AYUTTHAYA</p>
        </RevealOnScroll>
      </section>

      {/* ── Self check-in ────────────────────────────────────────────── */}
      <section className="bg-cream py-16 sm:py-20 md:py-24 px-5">
        <div className="max-w-content mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <RevealOnScroll>
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-float order-last lg:order-first">
                <Image
                  src={COMMON_PHOTOS.selfCheckinKeys}
                  alt="Self check-in key lockbox"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover card-image-zoom"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/20 to-transparent" />
              </div>
            </RevealOnScroll>

            <RevealOnScroll delay={100}>
              <div>
                <div className="section-rule justify-start mb-4">
                  <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
                </div>
                <h2 className="font-display text-4xl md:text-5xl text-brown mb-8 leading-tight text-balance">
                  {t('selfCheckinTitle')}
                </h2>
                <p className="font-body text-charcoal/65 leading-relaxed text-lg mb-8">
                  {t('selfCheckinText', facts)}
                </p>
                <Link
                  href="/self-checkin"
                  className="inline-flex items-center gap-2 text-sm font-body font-semibold text-terracotta hover:gap-3 transition-all duration-fast"
                >
                  {t('selfCheckinLink')}
                  <ArrowRight size={14} />
                </Link>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      <KranokDivider />

      {/* ── Contact section — address card + channel grid ─────────────── */}
      <section className="bg-cream pb-16 sm:pb-20 md:pb-24 px-5">
        <div className="max-w-content mx-auto">
          <RevealOnScroll className="text-center mb-8 sm:mb-12">
            <div className="section-rule justify-center mb-4">
              <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-brown mb-3">{t('contact.title')}</h2>
            <p className="font-body text-sm sm:text-base text-charcoal/55 max-w-md mx-auto">
              {t('contact.subtitle')}
            </p>
          </RevealOnScroll>

          {/* Address feature card */}
          <RevealOnScroll>
            <a
              href={MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block overflow-hidden rounded-2xl border border-gold/25 bg-gradient-to-br from-sand/30 via-cream to-cream p-6 sm:p-8 mb-5 hover:border-gold/55 hover:shadow-float transition-all duration-base active:scale-[0.995]"
            >
              {/* Decorative compass mark */}
              <svg
                viewBox="0 0 200 200"
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 text-gold/[0.10] group-hover:text-gold/[0.18] transition-colors duration-slow"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
              >
                <circle cx="100" cy="100" r="92" />
                <circle cx="100" cy="100" r="70" />
                <circle cx="100" cy="100" r="48" />
                <path d="M100 8 L100 192 M8 100 L192 100 M30 30 L170 170 M170 30 L30 170" strokeDasharray="2 4" />
                <path d="M100 20 L106 100 L100 110 L94 100 Z" fill="currentColor" stroke="none" opacity="0.7" />
              </svg>

              <div className="relative flex flex-col sm:flex-row sm:items-center gap-6">
                <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full border border-gold/40 bg-cream text-gold group-hover:border-gold group-hover:bg-gold/10 transition-colors duration-base">
                  <MapPin size={24} strokeWidth={1.5} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="eyebrow text-gold/70 mb-2">{t('contact.addressTitle')}</p>
                  <p className="font-display text-2xl sm:text-3xl text-brown leading-tight mb-1 text-balance">
                    {t('contact.soi', facts)}
                  </p>
                  <p className="font-body text-sm text-charcoal/60">
                    {t('contact.addressFull', facts)}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-gold/40 px-4 py-2 text-xs font-body font-medium tracking-[0.08em] uppercase text-brown group-hover:bg-gold/15 group-hover:border-gold/70 transition-colors duration-base">
                  {t('contact.openInMaps')}
                  <ArrowUpRight size={12} />
                </span>
              </div>
            </a>
          </RevealOnScroll>

          {/* Channel grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {contacts.map(({ key, Icon, href, label, value, external }, i) => (
              <RevealOnScroll key={key} delay={i * 50}>
                <a
                  href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className="group flex items-center gap-4 p-5 rounded-2xl bg-cream border border-sand/60 shadow-card hover:shadow-float hover:border-brown/30 transition-all duration-base active:scale-[0.99] h-full"
                >
                  <div className="w-10 h-10 rounded-xl bg-sand/50 group-hover:bg-brown/10 flex items-center justify-center shrink-0 transition-colors duration-fast">
                    <Icon size={18} className="text-celadon group-hover:text-brown transition-colors duration-fast" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs eyebrow text-charcoal/40 mb-0.5">{label}</p>
                    <p className="font-body text-sm font-medium text-charcoal group-hover:text-brown transition-colors duration-fast truncate">
                      {value}
                    </p>
                  </div>
                  <ArrowRight size={14} className="text-charcoal/20 group-hover:text-brown/60 shrink-0 transition-colors duration-fast" />
                </a>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

const MAPS_URL = hostel.maps

export default function AboutPage() {
  return <AboutContent />
}

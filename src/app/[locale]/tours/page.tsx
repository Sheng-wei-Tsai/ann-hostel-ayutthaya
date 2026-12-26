import { hostel } from '@/lib/hostel'
import { siteUrl } from '@/lib/site-url'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { Clock, Users, CheckCircle2, Sun, Moon, Bike, MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { cn } from '@/lib/utils'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'tours' })
  return {
    title: t('title'),
    description: 'Guided bicycle tours through Ayutthaya — ancient temples, riverside sunsets, and authentic local life.',
  }
}

// ── Static tour data ──────────────────────────────────────────────────────────
// Real content from the tour operator; used as display data when DB is empty.

const TOURS = [
  {
    id: 'city-culture',
    badge: 'DAY TOUR',
    badgeType: 'day' as const,
    name: 'Ayutthaya City Culture Ride',
    tagline: 'The Ultimate 3-Hour Bicycle Tour',
    description:
      'Experience the magic of the ancient Siamese capital. We cycle through the heart of Phra Nakhon Si Ayutthaya, the historic royal capital of Siam from 1350 to 1767 — balancing famous landmarks with hidden local gems.',
    duration: '3 hours',
    durationMins: 180,
    price: 1490,
    maxPax: 12,
    departs: 'Multiple daily',
    difficulty: 'Easy',
    hero: '/photos/tours/city-culture-hero.jpg',
    heroAlt: 'Cycling group at Wat Phra Mahathat ruins with ancient chedis in background',
    gallery: [
      { src: '/photos/tours/city-culture-arch.jpg', alt: 'Group posing inside Wat Ratchaburana archway with prang behind' },
      { src: '/photos/tours/city-culture-tree.jpg', alt: 'Family visiting the iconic Buddha head entwined in sacred tree roots' },
      { src: '/photos/tours/city-culture-monks.jpg', alt: 'Guests with Buddhist monks at Wihan Phra Mongkhon Bophit temple' },
    ],
    highlights: [
      'Pom Phet — one of the original sixteen city-wall fortresses',
      'Roti Road & local street life: taste Roti Sai Mai palm sugar crepes',
      'Wat Lokaya Sutharam — Thailand\'s magnificent 42m reclining Buddha',
      'UNESCO Ayutthaya Historical Park (World Heritage Site)',
      'Wat Phra Sri Sanphet — former Royal Palace grounds',
      'Wat Mahathat — the world-famous Buddha head in sacred tree roots',
    ],
    includes: [
      'Chilled water & authentic Thai snack',
      'Ferry river crossing on the Pasak River',
      'English-speaking expert guide',
      'Safety vest & quality bicycle',
    ],
    whatsapp: 'I\'m interested in the Ayutthaya City Culture Ride (3 hrs · ฿1,490/person). Could you please let me know your available dates?',
  },
  {
    id: 'colors',
    badge: 'FULL DAY',
    badgeType: 'day' as const,
    name: 'Colors of Ayutthaya',
    tagline: 'The Ultimate Cultural Bicycle Tour',
    description:
      'Culture, nature, and local flavors blend together on this 5–6 hour adventure. You will explore the picturesque outskirts of Ayutthaya where Dutch colonial history meets Thai Buddhist tradition along peaceful riverside backroads.',
    duration: '5–6 hours',
    durationMins: 330,
    price: 2190,
    maxPax: 12,
    departs: 'Morning',
    difficulty: 'Easy–Moderate',
    hero: '/photos/tours/colors-baan-hollanda.jpg',
    heroAlt: 'Historic wooden boat at Baan Hollanda museum, showcasing Dutch-Thai heritage',
    gallery: [
      { src: '/photos/tours/city-culture-arch.jpg', alt: 'Ancient temple ruins doorway framing Wat Ratchaburana prang' },
      { src: '/photos/tours/colors-bikes.jpg', alt: 'Bicycles parked at a stone Buddha temple in the historical park' },
    ],
    highlights: [
      'Baan Hollanda — Dutch–Thai heritage museum (when open)',
      'Scenic Pa Sak Riverbanks through quiet local neighbourhoods',
      'Traditional Muslim communities & colourful mosques',
      'Lush green rice fields meeting the brilliant blue sky',
      'Wat Chai Wattanaram — riverside architectural masterpiece',
      'Wat Phukhao Thong — the shimmering Golden Stupa over Ayutthaya Lake',
      'Wat Lokkayasutha — massive reclining Buddha beautifully lit',
      'Wat Phra Sri Sanphet & the world-famous Buddha-head tree',
    ],
    includes: [
      'Authentic Thai lunch at a local riverside restaurant',
      'Chilled water throughout the ride',
      'English-speaking expert guide',
      'Safety vest & quality bicycle',
    ],
    whatsapp: 'I\'m interested in the Colors of Ayutthaya Tour (5–6 hrs · ฿2,190/person). Could you please let me know your available dates?',
  },
  {
    id: 'sunset',
    badge: 'SUNSET & NIGHT',
    badgeType: 'night' as const,
    name: 'Ayutthaya Sunset Ride',
    tagline: 'An Enchanting Night Bicycle Tour',
    description:
      'Experience the former capital of Thailand like never before. As the sun dips below the horizon, ancient ruins come to life — temples glow golden against the night sky while your expert guide shares stories of powerful Thai kings.',
    duration: '3–4 hours',
    durationMins: 210,
    price: 1690,
    maxPax: 12,
    departs: '17:00 daily',
    difficulty: 'Easy',
    hero: '/photos/tours/sunset-temple.jpg',
    heroAlt: 'Cycling group at illuminated Wat Ratchaburana at night with warm golden light',
    gallery: [
      { src: '/photos/tours/sunset-night-rain.jpg', alt: 'Night cyclists with orange safety vests passing lit temples in the rain' },
      { src: '/photos/tours/sunset-boat.jpg', alt: 'Bikes loaded on a wooden ferry boat crossing the Chao Phraya River at golden hour' },
      { src: '/photos/tours/sunset-dinner.jpg', alt: 'Group enjoying authentic Thai dinner at a riverside restaurant' },
    ],
    highlights: [
      'Pom Phet Fortress at dusk — the historic city gateway',
      'Boat crossing of the majestic Chao Phraya River',
      'Wat Chai Wattanaram at sunset — perfect for golden-hour photos',
      'Local community market & Thai appetizers',
      'Wat Lokaya Sutha — the great reclining Buddha, beautifully lit',
      'Wat Phra Si Sanphet & Wat Mahathat by lamplight',
      'Bang Ian Night Market — authentic street food atmosphere',
      'Riverside dinner at a traditional local restaurant',
    ],
    includes: [
      'Thai appetizer at community market',
      'Authentic riverside dinner',
      'Chao Phraya River boat crossing',
      'Expert guide & safety equipment',
    ],
    whatsapp: 'I\'m interested in the Ayutthaya Sunset Ride (3–4 hrs · ฿1,690/person). Could you please let me know your available dates?',
  },
] as const

// ── Sub-components ────────────────────────────────────────────────────────────

function TourBadge({ type, label }: { type: 'day' | 'night'; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-body font-bold uppercase tracking-widest',
        type === 'day'
          ? 'bg-gold/20 text-gold border border-gold/40'
          : 'bg-cream/15 text-cream border border-cream/30',
      )}
    >
      {type === 'day' ? <Sun size={10} /> : <Moon size={10} />}
      {label}
    </span>
  )
}

type Tour = (typeof TOURS)[number]

function TourSection({ tour, reversed = false }: { tour: Tour; reversed?: boolean }) {
  const t = useTranslations('tours')
  const whatsappUrl = `${hostel.whatsapp}?text=${encodeURIComponent(tour.whatsapp)}`
  const isDark = tour.badgeType === 'night'

  return (
    <section
      id={tour.id}
      className={cn('relative', isDark ? 'bg-charcoal' : 'bg-cream')}
    >
      {/* ── Hero photo (full-width, tall) ──────────────────────────────── */}
      <div className="relative w-full overflow-hidden" style={{ height: 'clamp(400px, 62vh, 680px)' }}>
        <Image
          src={tour.hero}
          alt={tour.heroAlt}
          fill
          priority={tour.id === 'city-culture'}
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Gradient — stronger at bottom for text legibility */}
        <div
          className={cn(
            'absolute inset-0',
            isDark
              ? 'bg-gradient-to-t from-charcoal via-charcoal/50 to-charcoal/20'
              : 'bg-gradient-to-t from-charcoal/80 via-charcoal/30 to-transparent',
          )}
        />

        {/* Overlaid badge + title */}
        <div className="absolute bottom-0 inset-x-0 px-5 pb-10 max-w-content mx-auto">
          <TourBadge type={tour.badgeType} label={tour.badge} />
          <h2 className="mt-3 font-display text-4xl md:text-6xl text-cream leading-tight drop-shadow-lg">
            {tour.name}
          </h2>
          <p className="mt-2 font-body text-sm md:text-base text-cream/70 tracking-wide">
            {tour.tagline}
          </p>
        </div>
      </div>

      {/* ── Details panel ──────────────────────────────────────────────── */}
      <div className="max-w-content mx-auto px-5 py-10 sm:py-14 md:py-20">
        <div className={cn('grid lg:grid-cols-2 gap-12 lg:gap-20', reversed && 'lg:[&>*:first-child]:order-2')}>

          {/* Left: description + highlights */}
          <RevealOnScroll>
            <div className={cn('space-y-7', isDark ? 'text-cream/80' : 'text-charcoal/70')}>
              {/* Meta row */}
              <div className="flex flex-wrap gap-5">
                {[
                  { Icon: Clock, text: tour.duration },
                  { Icon: Users, text: t('maxPax', { n: tour.maxPax }) },
                  { Icon: Bike, text: `${t('departs')} ${tour.departs}` },
                  { Icon: MapPin, text: tour.difficulty },
                ].map(({ Icon, text }) => (
                  <span key={text} className={cn('flex items-center gap-1.5 text-xs font-body', isDark ? 'text-cream/50' : 'text-charcoal/45')}>
                    <Icon size={13} className={isDark ? 'text-gold' : 'text-celadon'} strokeWidth={1.5} />
                    {text}
                  </span>
                ))}
              </div>

              {/* Description */}
              <p className={cn('font-body text-base leading-relaxed', isDark ? 'text-cream/65' : 'text-charcoal/60')}>
                {tour.description}
              </p>

              {/* Highlights */}
              <div>
                <h3 className={cn('font-body text-xs uppercase tracking-widest font-semibold mb-4', isDark ? 'text-gold/70' : 'text-brown/50')}>
                  {t('highlights')}
                </h3>
                <ul className="space-y-2.5">
                  {tour.highlights.map((h) => (
                    <li key={h} className={cn('flex items-start gap-3 text-sm font-body leading-snug', isDark ? 'text-cream/70' : 'text-charcoal/65')}>
                      <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-gold/70 shrink-0 mt-1.5" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </RevealOnScroll>

          {/* Right: price, includes, gallery, CTA */}
          <RevealOnScroll delay={80}>
            <div className="space-y-6">
              {/* Price card */}
              <div className={cn('rounded-2xl p-6 border', isDark ? 'bg-cream/[0.06] border-cream/10' : 'bg-sand/30 border-sand/60')}>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-display text-5xl text-gold leading-none">{tour.price.toLocaleString()}</span>
                  <span className={cn('font-body text-sm', isDark ? 'text-cream/45' : 'text-charcoal/45')}>{t('thbPerPerson')}</span>
                </div>
                <p className={cn('text-xs font-body mb-5', isDark ? 'text-cream/35' : 'text-charcoal/35')}>
                  {t('feesIncluded')}
                </p>

                {/* Includes */}
                <h4 className={cn('font-body text-[10px] uppercase tracking-widest font-semibold mb-3', isDark ? 'text-cream/40' : 'text-brown/40')}>
                  {t('includes')}
                </h4>
                <ul className="space-y-2 mb-6">
                  {tour.includes.map((item) => (
                    <li key={item} className={cn('flex items-start gap-2.5 text-sm font-body', isDark ? 'text-cream/65' : 'text-charcoal/60')}>
                      <CheckCircle2 size={14} className="text-gold shrink-0 mt-0.5" strokeWidth={1.5} />
                      {item}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary w-full rounded-xl px-6 py-3.5 text-sm font-body font-semibold text-center flex items-center justify-center gap-2 shadow-float"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.534 5.857L.057 23.43a.5.5 0 0 0 .614.614l5.573-1.477A11.943 11.943 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.784 9.784 0 0 1-5.031-1.387l-.36-.214-3.733.989.993-3.629-.236-.374A9.784 9.784 0 0 1 2.182 12C2.182 6.562 6.562 2.182 12 2.182S21.818 6.562 21.818 12 17.438 21.818 12 21.818z"/>
                  </svg>
                  {t('bookWhatsapp')}
                </a>
              </div>

              {/* Photo gallery strip */}
              {tour.gallery.length > 0 && (
                <div className={cn('grid gap-2', tour.gallery.length === 3 ? 'grid-cols-3' : 'grid-cols-2')}>
                  {tour.gallery.map(({ src, alt }) => (
                    <div key={src} className="relative aspect-square rounded-xl overflow-hidden bg-sand">
                      <Image
                        src={src}
                        alt={alt}
                        fill
                        sizes="(max-width: 1024px) 33vw, 18vw"
                        className="object-cover transition-transform duration-slow hover:scale-105"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────

// TOURS_JSONLD is derived from TOURS — a static const, no user input.
// dangerouslySetInnerHTML is the standard Next.js pattern for JSON-LD; safe here.
const TOURS_JSONLD_STR = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Guided Bicycle Tours — Ayutthaya, Thailand',
  provider: {
    '@type': 'TourOperator',
    name: hostel.name,
    url: siteUrl(),
    telephone: hostel.e164,
  },
  itemListElement: TOURS.map((tour, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    item: {
      '@type': 'TouristTrip',
      name: tour.name,
      description: tour.description,
      offers: {
        '@type': 'Offer',
        price: tour.price,
        priceCurrency: 'THB',
        availability: 'https://schema.org/InStock',
      },
      duration: `PT${tour.durationMins}M`,
      maximumAttendeeCapacity: tour.maxPax,
    },
  })),
})

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  await params
  const t = await getTranslations('tours')

  return (
    <main className="min-h-[100dvh]">
      {/* TOURS_JSONLD_STR is a module-level const — safe, no user input */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: TOURS_JSONLD_STR }} />

      {/* ── Hero header ──────────────────────────────────────────────────── */}
      <section className="relative bg-charcoal overflow-hidden pt-20 pb-14 sm:py-28 md:py-36">
        {/* Temple silhouette bg */}
        <div className="absolute inset-0 opacity-[0.06]">
          <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full" fill="currentColor" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
            <path d="M0,320 L0,220 Q80,160 160,200 Q200,220 240,180 L260,120 L280,180 Q320,220 360,200 Q400,180 420,140 L440,60 L460,140 Q480,180 520,160 Q560,140 580,100 L600,40 L620,100 Q640,140 680,120 Q720,100 740,80 L760,20 L780,80 Q800,120 840,100 Q880,80 900,60 L920,20 L940,60 Q960,100 1000,80 Q1040,60 1060,40 L1080,0 L1100,40 Q1120,80 1160,60 Q1200,40 1220,60 L1240,100 Q1260,140 1300,120 Q1340,100 1360,120 L1380,160 Q1410,200 1440,180 L1440,320 Z" />
          </svg>
        </div>

        {/* Warm radial glow */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 100%, rgba(200,155,74,0.12) 0%, transparent 70%)' }} />

        <div className="relative max-w-content mx-auto px-5 text-center">
          <div className="section-rule justify-center mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream mb-5 leading-tight text-balance">
            Guided Bicycle Tours
          </h1>
          <p className="font-body text-base md:text-lg text-cream/55 max-w-xl mx-auto mb-8 sm:mb-10 leading-relaxed">
            Discover the ancient capital of Siam on two wheels — through temples, markets, riverside villages, and a thousand years of history.
          </p>

          {/* Tour anchor pills */}
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
            {TOURS.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                className="group flex items-center gap-2 rounded-full border border-cream/20 px-4 sm:px-5 py-2 sm:py-2.5 text-sm font-body text-cream/70 hover:border-gold/50 hover:text-gold transition-all duration-fast active:scale-[0.97]"
              >
                {t.badgeType === 'day' ? <Sun size={13} className="group-hover:text-gold transition-colors" /> : <Moon size={13} className="group-hover:text-gold transition-colors" />}
                {t.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tour sections ─────────────────────────────────────────────────── */}
      <TourSection tour={TOURS[0]} />

      <KranokDivider />

      <TourSection tour={TOURS[1]} reversed />

      <KranokDivider />

      <TourSection tour={TOURS[2]} />

      {/* ── Bottom CTA ────────────────────────────────────────────────────── */}
      <section className="bg-sand/25 py-14 sm:py-20 px-5">
        <RevealOnScroll className="max-w-2xl mx-auto text-center">
          <div className="section-rule mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 className="font-display text-3xl md:text-4xl text-brown mb-4">
            {t('ctaTitle')}
          </h2>
          <p className="font-body text-base text-charcoal/55 mb-8 leading-relaxed">
            {t('ctaBody')}
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3">
            <a
              href={`${hostel.whatsapp}?text=Hi%2C%20I'd%20like%20to%20know%20more%20about%20the%20Ayutthaya%20cycling%20tours.`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-body font-semibold shadow-float"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.534 5.857L.057 23.43a.5.5 0 0 0 .614.614l5.573-1.477A11.943 11.943 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.784 9.784 0 0 1-5.031-1.387l-.36-.214-3.733.989.993-3.629-.236-.374A9.784 9.784 0 0 1 2.182 12C2.182 6.562 6.562 2.182 12 2.182S21.818 6.562 21.818 12 17.438 21.818 12 21.818z"/>
              </svg>
              {t('ctaWhatsapp')}
            </a>
            <a
              href={hostel.tel}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-brown/30 px-8 py-3.5 text-sm font-body font-medium text-brown/80 hover:border-brown hover:text-brown transition-all duration-fast"
            >
              {hostel.phone}
            </a>
          </div>
        </RevealOnScroll>
      </section>
    </main>
  )
}

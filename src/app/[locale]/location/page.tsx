import { hostel, hostelValues } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { MapPin, ExternalLink, Landmark, Waves, Train, Store, Anchor, type LucideIcon } from 'lucide-react'
import { GoogleMapEmbed } from '@/components/marketing/GoogleMapEmbed'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { getDb } from '@/lib/db'
import { cachedDistance } from '@db/schema'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'location' })
  return { title: t('title') }
}

// Static fallback with hardcoded distances — shown until cron populates cachedDistance
const STATIC_NEARBY: { name: string; dist: string; Icon: LucideIcon }[] = [
  { name: 'Chao Phrom Market Pier',    dist: '400 m',  Icon: Anchor  },
  { name: 'Boat Noodle Row',           dist: '450 m',  Icon: Store   },
  { name: 'Bang Lan Night Market',     dist: '700 m',  Icon: Store   },
  { name: 'Wat Mahathat',             dist: '900 m',  Icon: Landmark },
  { name: 'Wat Ratchaburana',         dist: '1.1 km', Icon: Landmark },
  { name: 'Wat Phra Si Sanphet',      dist: '1.4 km', Icon: Landmark },
  { name: 'Ayutthaya Train Station',  dist: '2.1 km', Icon: Train   },
  { name: 'Wat Chaiwatthanaram',      dist: '3.8 km', Icon: Landmark },
]

// localId → Lucide icon mapping
const PLACE_ICONS: Record<string, LucideIcon> = {
  'boat-noodles': Store,
  'bang-lan-night-market': Store,
  'hua-ro-market': Store,
  'roti-sai-mai': Store,
  'busaba-cafe': Store,
  'wat-mahathat': Landmark,
  'wat-ratchaburana': Landmark,
  'wat-phra-si-sanphet': Landmark,
  'wat-lokayasutharam': Landmark,
  'wat-chaiwatthanaram': Landmark,
  'wat-yai-chai-mongkhon': Landmark,
  'wat-phu-khao-thong': Landmark,
  'chao-sam-phraya-museum': Landmark,
  'pom-phet': Waves,
  'ayothaya-floating-market': Waves,
  'bang-pa-in-royal-palace': Landmark,
  'wihan-phra-mongkhon-bophit': Landmark,
  'temple-light-up': Landmark,
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`
  return `${(meters / 1000).toFixed(1)} km`
}

export default async function LocationPage() {
  const t = await getTranslations('location')
  const facts = hostelValues(await getLocale())

  // Fetch live walking distances from DB cache (populated by cron)
  const db = getDb()
  const distanceRows = await db.select().from(cachedDistance)

  // Build display list — live rows from DB sorted by distance, or static fallback
  type NearbyItem = { name: string; dist: string; Icon: LucideIcon }
  let nearbyItems: NearbyItem[]

  if (distanceRows.length > 0) {
    const { PLACES_MAP } = await import('@/lib/places')
    nearbyItems = distanceRows
      .filter((r) => r.walkingMeters > 0)
      .sort((a, b) => a.walkingMeters - b.walkingMeters)
      .slice(0, 8)
      .map((r) => {
        const place = PLACES_MAP[r.localId]
        return {
          name: place?.nameEn ?? r.localId,
          dist: formatDistance(r.walkingMeters),
          Icon: PLACE_ICONS[r.localId] ?? Landmark,
        }
      })
  } else {
    nearbyItems = STATIC_NEARBY
  }

  return (
    <main className="min-h-[100dvh]">
      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="bg-charcoal relative overflow-hidden">
        {/* Abstract map grid watermark */}
        <div className="absolute inset-0 opacity-[0.035] pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 800 400" className="absolute inset-0 w-full h-full" fill="none" stroke="currentColor" strokeWidth="0.5">
            {Array.from({ length: 12 }, (_, i) => (
              <line key={`v${i}`} x1={i * 67} y1="0" x2={i * 67} y2="400" />
            ))}
            {Array.from({ length: 8 }, (_, i) => (
              <line key={`h${i}`} x1="0" y1={i * 50} x2="800" y2={i * 50} />
            ))}
          </svg>
        </div>

        {/* Warm glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 55% 60% at 80% 60%, rgba(200,155,74,0.08) 0%, transparent 65%)' }}
        />

        <div className="relative max-w-content mx-auto px-5 pt-24 pb-10 sm:pt-28 sm:pb-16">
          <RevealOnScroll>
            <p className="eyebrow text-gold/50 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA</p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-tight mb-5 text-balance">
              {t('title')}
            </h1>
            {/* Address pill */}
            <div className="inline-flex items-center gap-2.5 rounded-2xl border border-cream/10 bg-cream/[0.06] px-4 sm:px-5 py-2.5 max-w-full">
              <MapPin size={13} className="text-gold/60 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="font-body text-sm text-cream/55 break-words">{t('address', facts)}</span>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ── Map + Nearby ──────────────────────────────────────────────────── */}
      <section className="bg-cream px-5 py-12 sm:py-16">
        <div className="max-w-content mx-auto">
          <div className="lg:grid lg:grid-cols-3 lg:gap-10 space-y-10 lg:space-y-0 lg:items-start">

            {/* Map — spans 2 cols */}
            <RevealOnScroll className="lg:col-span-2 space-y-4">
              <GoogleMapEmbed height={420} placeId={hostel.placeId} />
              <a
                href={hostel.maps}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-body text-terracotta hover:underline"
              >
                {t('getDirections')} <ExternalLink size={13} aria-hidden="true" />
              </a>
            </RevealOnScroll>

            {/* Nearby attractions */}
            <RevealOnScroll delay={80}>
              <section>
                <div className="section-rule justify-start mb-5">
                  <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
                </div>
                <h2 className="font-display text-2xl text-brown mb-6">{t('nearbyTitle')}</h2>
                <div className="space-y-2">
                  {nearbyItems.map((place) => (
                    <div
                      key={place.name}
                      className="flex items-center gap-3 sm:gap-3.5 p-3.5 sm:p-4 rounded-xl border border-sand/60 hover:border-sand hover:shadow-card transition-all duration-fast group"
                    >
                      <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-celadon/10 shrink-0">
                        <place.Icon size={15} className="text-celadon group-hover:text-celadon/80 transition-colors" strokeWidth={1.5} aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-body font-medium text-charcoal truncate">{place.name}</p>
                      </div>
                      <span className="font-display text-xs text-charcoal/35 tabular-nums shrink-0">{place.dist}</span>
                    </div>
                  ))}
                </div>
              </section>
            </RevealOnScroll>

          </div>
        </div>
      </section>
    </main>
  )
}

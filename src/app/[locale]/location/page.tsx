import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import { MapPin, ExternalLink } from 'lucide-react'
import { GoogleMapEmbed } from '@/components/marketing/GoogleMapEmbed'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'location' })
  return { title: t('title') }
}

const NEARBY = [
  { name: 'Wat Phra Si Sanphet', dist: '0.8 km', type: '🏛️' },
  { name: 'Wat Mahathat', dist: '1.1 km', type: '🏛️' },
  { name: 'Wat Rachaburana', dist: '1.3 km', type: '🏛️' },
  { name: 'Chao Phraya River', dist: '0.4 km', type: '🌊' },
  { name: 'Ayutthaya Train Station', dist: '2.1 km', type: '🚆' },
  { name: '7-Eleven', dist: '1.2 km', type: '🏪' },
]

function LocationContent() {
  const t = useTranslations('location')

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-content mx-auto px-5 py-16 space-y-12">
        <header className="text-center">
          <h1 className="font-display text-4xl md:text-5xl text-brown mb-4">{t('title')}</h1>
          <div className="flex items-center justify-center gap-2 text-charcoal/60 font-body">
            <MapPin size={16} className="text-terracotta shrink-0" />
            <p>{t('address')}</p>
          </div>
        </header>

        {/* Map embed + nearby attractions — side-by-side on desktop */}
        <div className="lg:grid lg:grid-cols-3 lg:gap-10 space-y-8 lg:space-y-0 lg:items-start">
          {/* Map spans 2 cols */}
          <div className="lg:col-span-2 space-y-4">
            <GoogleMapEmbed height={420} />
            <a
              href="https://maps.google.com/?q=77/5+Ho+Ratthanachai+Ayutthaya+Thailand"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-body text-terracotta hover:underline"
            >
              {t('getDirections')} <ExternalLink size={13} />
            </a>
          </div>

          {/* Nearby attractions 1 col */}
          <section>
            <h2 className="font-display text-2xl text-brown mb-4">{t('nearbyTitle')}</h2>
            <div className="space-y-2">
              {NEARBY.map((place) => (
                <div
                  key={place.name}
                  className="flex items-center gap-3 p-4 rounded-xl bg-white border border-sand/50 shadow-card"
                >
                  <span className="text-xl shrink-0" aria-hidden="true">{place.type}</span>
                  <div className="min-w-0">
                    <p className="text-sm font-body font-medium text-charcoal truncate">{place.name}</p>
                    <p className="text-xs font-body text-charcoal/50">{place.dist}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

export default function LocationPage() {
  return <LocationContent />
}

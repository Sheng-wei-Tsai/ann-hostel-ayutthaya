import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import type { CachedAttraction } from '@db/schema'
import { Link } from '@/lib/i18n'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'

interface AttractionsNearbyProps {
  attractions: CachedAttraction[]
  locale: string
}

function walkOrRide(distanceKm: number, t: Awaited<ReturnType<typeof getTranslations>>): string {
  if (distanceKm <= 1.6) {
    // ~12.5 min per km on foot
    return t('walkMinutes', { min: Math.max(3, Math.round(distanceKm * 12.5)) })
  }
  // ~5 min per km by bicycle — the hostel's preferred mode
  return t('cycleMinutes', { min: Math.round(distanceKm * 5) })
}

// "Ancient city around the corner" — TAT-sourced historical buildings and
// temples ranked by distance from the hostel's front door.
export async function AttractionsNearby({ attractions, locale }: AttractionsNearbyProps) {
  const t = await getTranslations({ locale, namespace: 'events.nearby' })

  if (attractions.length === 0) return null

  return (
    <section className="mt-12 sm:mt-16" aria-labelledby="nearby-heading">
      <RevealOnScroll className="mb-6 sm:mb-8">
        <div className="section-rule justify-start mb-4">
          <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
        </div>
        <h2 id="nearby-heading" className="font-display text-3xl md:text-4xl text-brown leading-tight mb-2">
          {t('title')}
        </h2>
        <p className="font-body text-sm text-charcoal/50 italic">{t('subtitle')}</p>
      </RevealOnScroll>

      {/* Mobile: snap rail. Desktop: 4-col grid. */}
      <div className="flex md:grid md:grid-cols-4 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-5 pb-2 -mx-5 px-5 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {attractions.map((a, i) => (
          <RevealOnScroll key={a.externalId} delay={i * 50} className="shrink-0 w-[72%] sm:w-[46%] md:w-auto snap-start">
            <article className="group bg-cream rounded-xl overflow-hidden border border-sand/40 shadow-card card-spring h-full flex flex-col">
              <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                {a.imageUrl && (
                  <Image
                    src={a.imageUrl}
                    alt={a.name}
                    fill
                    sizes="(min-width: 768px) 25vw, 72vw"
                    className="object-cover transition-transform duration-slow group-hover:scale-[1.04]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/30 via-transparent to-transparent pointer-events-none" />
                {/* Distance stamp */}
                <span className="absolute bottom-3 left-3 bg-charcoal/75 backdrop-blur-sm text-cream font-mono text-[10px] uppercase tracking-[0.18em] px-2.5 py-1">
                  {a.distanceKm < 1
                    ? t('metersAway', { m: Math.round(a.distanceKm * 1000) })
                    : t('kmAway', { km: a.distanceKm.toFixed(1) })}
                </span>
              </div>

              <div className="p-4 flex flex-col flex-1">
                <h3 className="font-display text-lg text-brown leading-snug line-clamp-2 mb-1.5">{a.name}</h3>
                {a.introduction && (
                  <p className="font-body text-xs text-charcoal/55 leading-relaxed line-clamp-2 mb-3">
                    {a.introduction}
                  </p>
                )}
                <p className="mt-auto pt-2 border-t border-sand/50 font-mono text-[10px] uppercase tracking-[0.18em] text-terracotta">
                  {walkOrRide(a.distanceKm, t)}
                </p>
              </div>
            </article>
          </RevealOnScroll>
        ))}
      </div>

      <div className="mt-7 text-center">
        <Link href="/plan-around" className="text-sm font-body font-medium text-terracotta hover:underline">
          {t('planAround')} →
        </Link>
      </div>
    </section>
  )
}

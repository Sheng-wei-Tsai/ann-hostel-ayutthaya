import { isCurrentListing } from '@/lib/event-freshness'
import { unstable_cache } from 'next/cache'
import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { gt, and } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { cachedAttractions, cachedEvents, cachedFlights, curatedEvents, scheduledFlights } from '@db/schema'
import { getGuestSession } from '@/server/guest-auth'
import { EventsFlightsTabs } from '@/components/marketing/EventsFlightsTabs'
import { AttractionsNearby } from '@/components/marketing/AttractionsNearby'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { Link } from '@/lib/i18n'

type Locale = 'en' | 'th' | 'zh' | 'zh-TW'

const getEventsPageData = unstable_cache(
  async () => {
    const db = getDb()
    const now = new Date()
    const [events, localEvents, flights, scheduled, attractions] = await Promise.all([
      db
        .select()
        .from(cachedEvents)
        .where(gt(cachedEvents.eventDate, now))
        .orderBy(cachedEvents.eventDate)
        .limit(30),
      db
        .select()
        .from(curatedEvents)
        .where(and(gt(curatedEvents.eventDate, now), curatedEvents.active))
        .orderBy(curatedEvents.eventDate)
        .limit(60),
      db
        .select()
        .from(cachedFlights)
        .orderBy(cachedFlights.scheduledArrival)
        .limit(20),
      db
        .select()
        .from(scheduledFlights)
        .where(and(gt(scheduledFlights.scheduledArrival, now), gt(scheduledFlights.expiresAt, now)))
        .orderBy(scheduledFlights.scheduledArrival)
        .limit(50),
      db
        .select()
        .from(cachedAttractions)
        .orderBy(cachedAttractions.distanceKm)
        .limit(8),
    ])
    return { events, localEvents, flights, scheduled, attractions }
  },
  // v2: payload shape gained `attractions` — key bumped because the Next data
  // cache persists across deploys and would otherwise serve the old shape.
  ['events-page-data-v2'],
  { revalidate: 3600 },
)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'events' })
  return { title: t('title') }
}

export default async function EventsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'events' })

  let events: (typeof cachedEvents.$inferSelect)[] = []
  let localEvents: (typeof curatedEvents.$inferSelect)[] = []
  let flights: (typeof cachedFlights.$inferSelect)[] = []
  let scheduled: (typeof scheduledFlights.$inferSelect)[] = []
  let attractions: (typeof cachedAttractions.$inferSelect)[] = []
  let guestSession: { accountId: number; email: string } | null = null

  try {
    guestSession = await getGuestSession()
  } catch {
    // No session
  }

  try {
    const data = await getEventsPageData()
    events = data.events
    localEvents = data.localEvents
    flights = data.flights
    scheduled = data.scheduled
    attractions = data.attractions
  } catch {
    // Render translated empty states instead of predicting festival dates.
  }
  const now = new Date()
  events = events.filter(event => isCurrentListing(event, now))
  flights = flights.filter(flight => new Date(flight.expiresAt) > now)
  scheduled = scheduled.filter(flight => new Date(flight.expiresAt) > now && new Date(flight.scheduledArrival) > now)
  localEvents = localEvents.filter(event => new Date(event.eventDate) > now)

  return (
    <main className="min-h-[100dvh]">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="bg-charcoal relative overflow-hidden">
        {/* Lantern scatter — decorative dots */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {[
            { top: '20%', left: '8%',  size: 3, opacity: 0.25 },
            { top: '55%', left: '15%', size: 2, opacity: 0.15 },
            { top: '35%', left: '78%', size: 4, opacity: 0.20 },
            { top: '70%', left: '85%', size: 2, opacity: 0.12 },
            { top: '15%', left: '55%', size: 3, opacity: 0.18 },
            { top: '80%', left: '42%', size: 2, opacity: 0.14 },
          ].map((dot, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-gold"
              style={{ top: dot.top, left: dot.left, width: dot.size * 2, height: dot.size * 2, opacity: dot.opacity }}
            />
          ))}
        </div>

        {/* Warm radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 55% at 30% 60%, rgba(200,155,74,0.08) 0%, transparent 65%)' }}
        />

        <div className="relative max-w-content mx-auto px-5 pt-24 pb-10 sm:pt-28 sm:pb-14">
          <p className="eyebrow text-gold/50 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-tight mb-4 text-balance max-w-2xl">
            {t('title')}
          </h1>
          <p className="font-body text-cream/85 text-base sm:text-lg max-w-xl italic leading-relaxed">
            {t('subtitle')}
          </p>
        </div>
      </section>

      <div className="pb-14 sm:pb-20 px-5">
      <div className="max-w-content mx-auto">
        <div className="py-8 sm:py-10">
        <KranokDivider />

        <EventsFlightsTabs
          events={events}
          curatedEvents={localEvents}
          flights={flights}
          scheduledFlights={scheduled}
          locale={locale as Locale}
          isLoggedIn={!!guestSession}
        />

        {/* Historical buildings & temples around the hostel (TAT-sourced) */}
        <AttractionsNearby attractions={attractions} locale={locale} />

        {/* Conversion footer — link back to booking and tours */}
        <div className="mt-12 sm:mt-16 rounded-2xl bg-charcoal px-6 sm:px-8 py-10 sm:py-12 text-center relative overflow-hidden">
          {/* Subtle temple silhouette pattern */}
          <div className="absolute bottom-0 inset-x-0 opacity-[0.04] pointer-events-none select-none">
            <svg viewBox="0 0 800 120" className="w-full h-auto" fill="currentColor" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
              <path d="M0,120 L0,80 Q20,70 40,80 Q60,90 80,80 Q100,70 120,80 Q140,90 160,80 Q180,70 200,80 Q220,90 240,80 Q260,70 280,80 Q300,90 320,80 Q340,70 360,80 Q380,90 400,80 Q420,70 440,80 Q460,90 480,80 Q500,70 520,80 Q540,90 560,80 Q580,70 600,80 Q620,90 640,80 Q660,70 680,80 Q700,90 720,80 Q740,70 760,80 Q780,90 800,80 L800,120 Z" />
              <rect x="180" y="20" width="8" height="60" />
              <rect x="170" y="30" width="28" height="50" />
              <polygon points="184,20 184,10 188,5 192,10 192,20" />
              <rect x="380" y="15" width="10" height="65" />
              <rect x="368" y="25" width="34" height="55" />
              <polygon points="384,15 384,5 390,0 396,5 396,15" />
              <rect x="600" y="22" width="8" height="58" />
              <rect x="590" y="32" width="28" height="48" />
              <polygon points="604,22 604,12 608,7 612,12 612,22" />
            </svg>
          </div>

          <p className="font-display text-3xl text-cream mb-2 relative z-10">{t('ctaBannerTitle')}</p>
          <p className="font-body text-sm text-cream/85 italic mb-7 relative z-10">{t('ctaBannerSubtitle')}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 relative z-10">
            <Link
              href="/book"
              className="btn-primary inline-block px-7 py-3 rounded-full text-sm font-body font-semibold shadow-float"
            >
              {t('ctaBook')}
            </Link>
            <Link
              href="/tours"
              className="inline-block px-7 py-3 rounded-full border border-cream/25 text-cream/80 text-sm font-body hover:border-cream/50 hover:text-cream transition-all duration-fast"
            >
              {t('ctaTours')}
            </Link>
          </div>
        </div>
      </div>
      </div>
      </div>
    </main>
  )
}

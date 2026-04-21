import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { gt, and } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { cachedEvents, cachedFlights, curatedEvents, scheduledFlights } from '@db/schema'
import { getGuestSession } from '@/server/guest-auth'
import { EventsFlightsTabs } from '@/components/marketing/EventsFlightsTabs'
import { KranokDivider } from '@/components/brand/KranokDivider'

type Locale = 'en' | 'th' | 'zh'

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

  const now = new Date()
  let events: (typeof cachedEvents.$inferSelect)[] = []
  let localEvents: (typeof curatedEvents.$inferSelect)[] = []
  let flights: (typeof cachedFlights.$inferSelect)[] = []
  let scheduled: (typeof scheduledFlights.$inferSelect)[] = []
  let guestSession: { accountId: number; email: string } | null = null

  // Guest session — non-critical, degrades gracefully
  try {
    guestSession = await getGuestSession()
  } catch {
    // No session
  }

  try {
    const db = getDb()
    ;[events, localEvents, flights, scheduled] = await Promise.all([
      db
        .select()
        .from(cachedEvents)
        .where(gt(cachedEvents.eventDate, now))
        .orderBy(cachedEvents.eventDate)
        .limit(12),
      db
        .select()
        .from(curatedEvents)
        .where(and(gt(curatedEvents.eventDate, now), curatedEvents.active))
        .orderBy(curatedEvents.eventDate)
        .limit(20),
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
    ])
  } catch {
    // DB unavailable — show empty state with tabs still visible
  }

  return (
    <main className="pt-24 pb-20 px-5 min-h-screen">
      <div className="max-w-content mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="font-display text-4xl md:text-5xl text-brown mb-3">
            {t('title')}
          </h1>
          <p className="font-body text-base text-charcoal/60 max-w-lg mx-auto">
            {t('subtitle')}
          </p>
        </div>

        <KranokDivider className="mb-10" />

        <EventsFlightsTabs
          events={events}
          curatedEvents={localEvents}
          flights={flights}
          scheduledFlights={scheduled}
          locale={locale as Locale}
          isLoggedIn={!!guestSession}
        />
      </div>
    </main>
  )
}

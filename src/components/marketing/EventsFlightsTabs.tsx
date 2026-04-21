'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { EventCard } from '@/components/marketing/EventCard'
import { CuratedEventCard } from '@/components/marketing/CuratedEventCard'
import { FlightCard } from '@/components/marketing/FlightCard'
import { ScheduledFlightCard } from '@/components/marketing/ScheduledFlightCard'
import type { CachedEvent, CachedFlight, CuratedEvent, ScheduledFlight } from '@db/schema'

type EventFilter = 'all' | 'local' | 'international'
type Locale = 'en' | 'th' | 'zh'

interface EventsFlightsTabsProps {
  events: CachedEvent[]
  curatedEvents: CuratedEvent[]
  flights: CachedFlight[]
  scheduledFlights: ScheduledFlight[]
  locale: Locale
  isLoggedIn: boolean
}

export function EventsFlightsTabs({
  events,
  curatedEvents,
  flights,
  scheduledFlights,
  locale,
  isLoggedIn,
}: EventsFlightsTabsProps) {
  const t = useTranslations('events')
  const [filter, setFilter] = useState<EventFilter>('all')

  const showInternational = filter === 'all' || filter === 'international'
  const showLocal = filter === 'all' || filter === 'local'

  const totalEvents = (showInternational ? events.length : 0) + (showLocal ? curatedEvents.length : 0)

  return (
    <Tabs defaultValue="events">
      <TabsList>
        <TabsTrigger value="events">{t('eventsTab')}</TabsTrigger>
        <TabsTrigger value="flights">{t('flightsTab')}</TabsTrigger>
      </TabsList>

      {/* ── Events Tab ─────────────────────────────────────────────────────────── */}
      <TabsContent value="events">
        {/* Filter bar */}
        <div className="flex gap-2 mt-6 mb-4">
          {(['all', 'local', 'international'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-sm font-body transition-colors ${
                filter === f
                  ? 'bg-brown text-cream'
                  : 'bg-sand text-charcoal hover:bg-sand/70'
              }`}
            >
              {f === 'all' && t('filterAll')}
              {f === 'local' && t('filterLocal')}
              {f === 'international' && t('filterInternational')}
            </button>
          ))}
        </div>

        {totalEvents === 0 ? (
          <p className="py-12 text-center text-charcoal/50 font-body">{t('noEvents')}</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {showLocal && curatedEvents.map((event) => (
              <CuratedEventCard key={`curated-${event.id}`} event={event} locale={locale} />
            ))}
            {showInternational && events.map((event) => (
              <EventCard key={`cached-${event.id}`} event={event} />
            ))}
          </div>
        )}
      </TabsContent>

      {/* ── Flights Tab ────────────────────────────────────────────────────────── */}
      <TabsContent value="flights">
        <div className="mt-6 space-y-8">
          {/* Scheduled arrivals (AviationStack — forward-looking) */}
          {scheduledFlights.length > 0 && (
            <section>
              <h3 className="font-display text-lg text-brown mb-3">
                {t('scheduledArrivals')}
              </h3>
              {(['BKK', 'DMK'] as const).map((code) => {
                const airportFlights = scheduledFlights.filter((f) => f.airportCode === code)
                if (airportFlights.length === 0) return null
                return (
                  <div key={code} className="mb-6">
                    <h4 className="font-body text-sm font-semibold text-charcoal/50 uppercase tracking-wide mb-2">
                      {t(`airport.${code}`)}
                    </h4>
                    <div className="bg-white rounded-2xl shadow-card px-4 py-2">
                      {airportFlights.map((flight) => (
                        <ScheduledFlightCard key={flight.id} flight={flight} />
                      ))}
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {/* Sign-in prompt for guests who aren't logged in */}
          {!isLoggedIn && (
            <div className="p-4 rounded-xl bg-sand/40 border border-sand text-center">
              <p className="font-body text-sm text-charcoal/60 mb-2">
                {t('saveFlightPrompt')}
              </p>
              <Link
                href={`/${locale}/guest/login`}
                className="inline-block px-4 py-2 rounded-lg bg-brown text-cream text-sm font-body hover:bg-brown/90 transition-colors"
              >
                {t('signInToSave')}
              </Link>
            </div>
          )}

          {/* Recent / historical arrivals (OpenSky) */}
          {flights.length > 0 && (
            <section>
              <h3 className="font-display text-lg text-brown mb-3">
                {t('recentArrivals')}
              </h3>
              {(['DMK', 'BKK'] as const).map((code) => {
                const airportFlights = flights.filter((f) => f.airportCode === code)
                if (airportFlights.length === 0) return null
                return (
                  <div key={code} className="mb-6">
                    <h4 className="font-body text-sm font-semibold text-charcoal/50 uppercase tracking-wide mb-2">
                      {t(`airport.${code}`)}
                    </h4>
                    <div className="bg-white rounded-2xl shadow-card px-4 py-2">
                      {airportFlights.map((flight) => (
                        <FlightCard key={flight.id} flight={flight} />
                      ))}
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {scheduledFlights.length === 0 && flights.length === 0 && (
            <p className="py-12 text-center text-charcoal/50 font-body">{t('noFlights')}</p>
          )}
        </div>
      </TabsContent>
    </Tabs>
  )
}

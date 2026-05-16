'use client'

import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { FlightCard } from '@/components/marketing/FlightCard'
import { ScheduledFlightCard } from '@/components/marketing/ScheduledFlightCard'
import { EventsSearchEngine } from '@/components/marketing/EventsSearchEngine'
import { SaveFlightForm } from '@/components/marketing/SaveFlightForm'
import type { CachedEvent, CachedFlight, CuratedEvent, ScheduledFlight } from '@db/schema'

type Locale = 'en' | 'th' | 'zh' | 'zh-TW'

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

  return (
    <Tabs defaultValue="events">
      <TabsList>
        <TabsTrigger value="events">{t('eventsTab')}</TabsTrigger>
        <TabsTrigger value="flights">{t('flightsTab')}</TabsTrigger>
      </TabsList>

      {/* ── Events Tab ─────────────────────────────────────────────────────────── */}
      <TabsContent value="events" className="mt-6">
        <EventsSearchEngine events={events} curatedEvents={curatedEvents} locale={locale} />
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
                    <div className="divide-y divide-gold/20 border-t border-b border-gold/15">
                      {airportFlights.map((flight) => (
                        <ScheduledFlightCard key={flight.id} flight={flight} />
                      ))}
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {/* Save flight — show form when logged in, sign-in prompt otherwise */}
          {isLoggedIn ? (
            <SaveFlightForm />
          ) : (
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
                    <div className="divide-y divide-gold/20 border-t border-b border-gold/15">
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

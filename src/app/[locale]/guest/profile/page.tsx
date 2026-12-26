import { siteUrl } from '@/lib/site-url'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getGuestSession, guestSignOut } from '@/server/guest-auth'
import { getDb } from '@/lib/db'
import { guestAccounts, guests, reservations, savedFlights } from '@db/schema'
import { eq, desc, inArray } from 'drizzle-orm'
import { CalendarDays } from 'lucide-react'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import { EditProfileForm } from './EditProfileForm'
import { Link } from '@/lib/i18n'
import { generateGoogleCalendarUrl } from '@/lib/calendar'
import { randomBytes } from 'crypto'
import { SaveFlightForm } from '@/components/marketing/SaveFlightForm'
import { SubscribeCalendarBlock } from '@/components/marketing/SubscribeCalendarBlock'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'guest.profile' })
  return { title: t('title') }
}

export default async function GuestProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const session = await getGuestSession()
  if (!session) redirect(`/${locale}/guest/login`)

  const t = await getTranslations({ locale, namespace: 'guest.profile' })
  const db = getDb()

  const [account] = await db
    .select()
    .from(guestAccounts)
    .where(eq(guestAccounts.id, session.accountId))
    .limit(1)

  if (!account) redirect(`/${locale}/guest/login`)

  // Ensure calendar token exists — generate lazily on first profile visit
  if (!account.calendarToken) {
    const token = randomBytes(32).toString('hex')
    await db
      .update(guestAccounts)
      .set({ calendarToken: token })
      .where(eq(guestAccounts.id, session.accountId))
    account.calendarToken = token
  }

  const baseUrl = siteUrl()
  const webcalUrl = `webcal://${baseUrl.replace(/^https?:\/\//, '')}/api/calendar/saved-flights/${account.calendarToken}`
  const httpsCalUrl = `${baseUrl}/api/calendar/saved-flights/${account.calendarToken}`

  // Past bookings (via guest rows linked to this account)
  const guestRows = await db
    .select({ id: guests.id })
    .from(guests)
    .where(eq(guests.accountId, session.accountId))

  const guestIds = guestRows.map((g) => g.id)
  const pastBookings = guestIds.length > 0
    ? await db
        .select()
        .from(reservations)
        .where(inArray(reservations.guestId, guestIds))
        .orderBy(desc(reservations.createdAt))
        .limit(5)
    : []

  // Saved flights
  const myFlights = await db
    .select()
    .from(savedFlights)
    .where(eq(savedFlights.accountId, session.accountId))
    .orderBy(desc(savedFlights.arrivalDate))

  return (
    <main className="min-h-[100dvh] bg-cream px-5 py-16">
      <div className="max-w-2xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl text-brown">{t('title')}</h1>
            <p className="font-body text-sm text-charcoal/90 mt-1">{session.email}</p>
          </div>
          <form action={async () => { 'use server'; await guestSignOut() }}>
            <Button type="submit" variant="outline" size="sm">
              {t('signOut')}
            </Button>
          </form>
        </div>

        <KranokDivider />

        {/* Edit profile */}
        <section>
          <h2 className="font-display text-xl text-brown mb-5">{t('editInfo')}</h2>
          <div className="bg-cream rounded-2xl border border-sand shadow-card p-6">
            <EditProfileForm account={account} />
          </div>
        </section>

        {/* Saved flights */}
        <section>
          <h2 className="font-display text-xl text-brown mb-5">{t('savedFlights')}</h2>

          {/* Track a new flight */}
          <div className="mb-5">
            <SaveFlightForm />
          </div>

          {myFlights.length === 0 ? (
            <p className="text-sm font-body text-charcoal/90">{t('noFlights')}</p>
          ) : (
            <ul className="space-y-3">
              {myFlights.map((flight) => {
                const arrivalDate = flight.scheduledArrival
                  ? new Date(flight.scheduledArrival)
                  : null

                const icsUrl = arrivalDate
                  ? `/api/calendar/flight?flight=${encodeURIComponent(flight.flightNumber)}&airport=${flight.arrivalAirport}&arrival=${encodeURIComponent(arrivalDate.toISOString())}&from=${encodeURIComponent(flight.departureCity ?? '')}`
                  : null

                const googleUrl = arrivalDate
                  ? generateGoogleCalendarUrl({
                      title: `Flight ${flight.flightNumber} arrives ${flight.arrivalAirport}`,
                      start: arrivalDate,
                      end: new Date(arrivalDate.getTime() + 60 * 60 * 1000),
                      location: flight.arrivalAirport === 'BKK'
                        ? 'Suvarnabhumi Airport, Bangkok, Thailand'
                        : 'Don Mueang Airport, Bangkok, Thailand',
                      description: `Flight: ${flight.flightNumber}${flight.departureCity ? `\\nFrom: ${flight.departureCity}` : ''}`,
                    })
                  : null

                return (
                  <li key={flight.id} className="bg-cream rounded-2xl border border-sand shadow-card p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="font-mono font-bold text-brown">{flight.flightNumber}</p>
                        {flight.airlineName && (
                          <p className="text-xs font-body text-charcoal/90 truncate">{flight.airlineName}</p>
                        )}
                        <p className="text-xs font-body text-charcoal/90 mt-0.5">
                          {flight.arrivalAirport} · {formatDate(flight.arrivalDate, locale)}
                          {flight.departureCity && ` · from ${flight.departureCity}`}
                        </p>
                        {flight.notes && (
                          <p className="text-xs font-body text-charcoal/90 mt-0.5">{flight.notes}</p>
                        )}
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-2">
                        <Badge variant="celadon">{flight.arrivalAirport}</Badge>
                        {(icsUrl || googleUrl) && (
                          <div className="flex gap-1.5">
                            {icsUrl && (
                              <a
                                href={icsUrl}
                                download={`flight-${flight.flightNumber}.ics`}
                                aria-label={t('subscribe.apple')}
                                className="inline-flex items-center gap-1 text-[10px] font-body text-charcoal/90 hover:text-brown px-1.5 py-0.5 rounded border border-sand hover:border-brown/30 transition-colors"
                              >
                                <CalendarDays className="w-2.5 h-2.5" aria-hidden="true" />
                                Apple
                              </a>
                            )}
                            {googleUrl && (
                              <a
                                href={googleUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t('subscribe.google')}
                                className="inline-flex items-center gap-1 text-[10px] font-body text-charcoal/90 hover:text-brown px-1.5 py-0.5 rounded border border-sand hover:border-brown/30 transition-colors"
                              >
                                <CalendarDays className="w-2.5 h-2.5" aria-hidden="true" />
                                Google
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {myFlights.length > 0 && (
            <>
              <SubscribeCalendarBlock webcalUrl={webcalUrl} httpsUrl={httpsCalUrl} />
              <p className="text-xs font-body text-charcoal/90 mt-3">
                {t('subscribeCalendarHint')}{' '}
                <a
                  href={httpsCalUrl}
                  className="text-brown hover:underline"
                  download="my-flights.ics"
                >
                  {t('downloadAll')}
                </a>
              </p>
            </>
          )}
        </section>

        {/* Past bookings */}
        <section>
          <h2 className="font-display text-xl text-brown mb-5">{t('pastBookings')}</h2>
          {pastBookings.length === 0 ? (
            <p className="text-sm font-body text-charcoal/90">{t('noBookings')}</p>
          ) : (
            <ul className="space-y-3">
              {pastBookings.map((res) => (
                <li key={res.id} className="bg-cream rounded-2xl border border-sand shadow-card p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono font-bold text-brown tracking-widest">{res.code}</p>
                      <p className="text-xs font-body text-charcoal/90">
                        {formatDate(res.checkIn, locale)} → {formatDate(res.checkOut, locale)}
                      </p>
                    </div>
                    <Link href={`/confirmation/${res.code}`} className="text-xs font-body text-brown hover:underline shrink-0">
                      View →
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}

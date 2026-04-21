import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getGuestSession, guestSignOut } from '@/server/guest-auth'
import { getDb } from '@/lib/db'
import { guestAccounts, guests, reservations, savedFlights } from '@db/schema'
import { eq, desc } from 'drizzle-orm'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import { EditProfileForm } from './EditProfileForm'
import { Link } from '@/lib/i18n'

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
        .where(eq(reservations.guestId, guestIds[0]!))  // show latest linked guest's bookings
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
    <main className="min-h-screen bg-cream px-5 py-16">
      <div className="max-w-2xl mx-auto space-y-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl text-brown">{t('title')}</h1>
            <p className="font-body text-sm text-charcoal/50 mt-1">{session.email}</p>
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
          <div className="bg-white rounded-2xl border border-sand shadow-card p-6">
            <EditProfileForm account={account} />
          </div>
        </section>

        {/* Saved flights */}
        <section>
          <h2 className="font-display text-xl text-brown mb-5">{t('savedFlights')}</h2>
          {myFlights.length === 0 ? (
            <p className="text-sm font-body text-charcoal/50">{t('noFlights')}</p>
          ) : (
            <ul className="space-y-3">
              {myFlights.map((flight) => (
                <li key={flight.id} className="bg-white rounded-2xl border border-sand shadow-card p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-mono font-bold text-brown">{flight.flightNumber}</p>
                    <p className="text-xs font-body text-charcoal/50">
                      {flight.arrivalAirport} · {formatDate(flight.arrivalDate, locale)}
                    </p>
                    {flight.notes && (
                      <p className="text-xs font-body text-charcoal/40 mt-0.5">{flight.notes}</p>
                    )}
                  </div>
                  <Badge variant="celadon">{flight.arrivalAirport}</Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs font-body text-charcoal/40 mt-3">
            <Link href="/events" className="hover:underline text-brown">
              {t('addFlight')} →
            </Link>
          </p>
        </section>

        {/* Past bookings */}
        <section>
          <h2 className="font-display text-xl text-brown mb-5">{t('pastBookings')}</h2>
          {pastBookings.length === 0 ? (
            <p className="text-sm font-body text-charcoal/50">{t('noBookings')}</p>
          ) : (
            <ul className="space-y-3">
              {pastBookings.map((res) => (
                <li key={res.id} className="bg-white rounded-2xl border border-sand shadow-card p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono font-bold text-brown tracking-widest">{res.code}</p>
                      <p className="text-xs font-body text-charcoal/50">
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

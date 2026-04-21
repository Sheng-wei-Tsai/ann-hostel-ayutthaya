import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getDb } from '@/lib/db'
import { reservations, guests, reservationBeds, beds, lockboxCodes } from '@db/schema'
import { eq, and, isNotNull, lte } from 'drizzle-orm'
import { formatDate, formatThb } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { cancelReservation } from '@/server/actions/cancelReservation'
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog'
import { AddToCalendarButtons } from '@/components/booking/AddToCalendarButtons'
import { generateGoogleCalendarUrl } from '@/lib/calendar'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; code: string }>
}): Promise<Metadata> {
  const { locale, code } = await params
  const t = await getTranslations({ locale, namespace: 'confirmation' })
  return { title: `${t('title')} — ${code}` }
}

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ locale: string; code: string }>
}) {
  const { locale, code } = await params
  const t = await getTranslations({ locale, namespace: 'confirmation' })
  const db = getDb()

  const [row] = await db
    .select({ reservation: reservations, guest: guests })
    .from(reservations)
    .innerJoin(guests, eq(reservations.guestId, guests.id))
    .where(eq(reservations.code, code))
    .limit(1)

  if (!row) notFound()

  const { reservation, guest } = row

  // Beds assigned to this reservation
  const reservedBeds = await db
    .select({ label: beds.label })
    .from(reservationBeds)
    .innerJoin(beds, eq(reservationBeds.bedId, beds.id))
    .where(eq(reservationBeds.reservationId, reservation.id))

  const uniqueBedLabels = [...new Set(reservedBeds.map((b) => b.label))].join(', ')

  // Lockbox code — only show if check-in is within 24h
  const now = new Date()
  const checkInDate = new Date(`${reservation.checkIn}T14:00:00+07:00`)
  const hoursUntilCheckin = (checkInDate.getTime() - now.getTime()) / 3_600_000
  const showLockbox = hoursUntilCheckin <= 24 && hoursUntilCheckin >= 0

  const [lockbox] = await db
    .select({ code: lockboxCodes.code })
    .from(lockboxCodes)
    .where(eq(lockboxCodes.reservationId, reservation.id))
    .limit(1)

  const statusVariant =
    reservation.status === 'confirmed'
      ? 'success'
      : reservation.status === 'pending'
        ? 'pending'
        : 'error'

  // Calendar URLs — pre-computed server-side
  const tCal = await getTranslations({ locale, namespace: 'calendar' })
  const calCheckIn = new Date(`${reservation.checkIn}T14:00:00+07:00`)
  const calCheckOut = new Date(`${reservation.checkOut}T12:00:00+07:00`)
  const baseUrl = process.env.NEXT_PUBLIC_URL ?? ''
  const googleCalendarUrl = generateGoogleCalendarUrl({
    title: `UNIT 2 Hostel — ${code}`,
    start: calCheckIn,
    end: calCheckOut,
    location: '77/5 Ho Ratthanachai, Ayutthaya 13000, Thailand',
    description: `Confirmation: ${code}\nhttps://wa.me/66990022486`,
  })

  return (
    <main className="min-h-screen bg-cream px-5 py-16">
      <div className="max-w-lg mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="text-5xl mb-4" aria-hidden="true">
            {reservation.status === 'confirmed' ? '🎉' : reservation.status === 'pending' ? '⏳' : '❌'}
          </div>
          <h1 className="font-display text-3xl text-brown mb-2">{t('title')}</h1>
          <p className="font-body text-charcoal/60">{t('subtitle', { email: guest.email })}</p>
          <Badge variant={statusVariant} className="mt-3">
            {reservation.status}
          </Badge>
        </div>

        <KranokDivider />

        {/* Reservation details */}
        <div className="bg-white rounded-2xl border border-sand/50 shadow-card p-6 space-y-4">
          <div className="flex justify-between items-start">
            <span className="text-sm font-body text-charcoal/50">{t('code')}</span>
            <span className="font-mono text-lg font-bold text-brown tracking-widest">{code}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm font-body">
            <div>
              <p className="text-charcoal/50 mb-0.5">{t('checkin')}</p>
              <p className="font-medium text-charcoal">{formatDate(reservation.checkIn, locale)}</p>
            </div>
            <div>
              <p className="text-charcoal/50 mb-0.5">{t('checkout')}</p>
              <p className="font-medium text-charcoal">{formatDate(reservation.checkOut, locale)}</p>
            </div>
          </div>

          <div className="text-sm font-body">
            <p className="text-charcoal/50 mb-0.5">{t('beds')}</p>
            <p className="font-medium text-charcoal">Beds {uniqueBedLabels}</p>
          </div>

          <div className="pt-3 border-t border-sand flex justify-between text-sm font-body">
            <span className="text-charcoal/50">Total</span>
            <span className="font-medium text-charcoal">{formatThb(reservation.totalThb)}</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-charcoal/50">Deposit paid</span>
            <span className="text-success font-medium">{formatThb(reservation.depositThb)}</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-charcoal/50">Balance at check-in</span>
            <span className="text-charcoal">{formatThb(reservation.totalThb - reservation.depositThb)}</span>
          </div>
        </div>

        {/* Lockbox */}
        <div className="bg-gold/10 border border-gold/30 rounded-2xl p-5">
          <h2 className="font-display text-lg text-brown mb-2">{t('lockbox.title')}</h2>
          {showLockbox && lockbox ? (
            <p className="font-mono text-2xl text-brown font-bold tracking-widest">
              {t('lockbox.reveal', { code: lockbox.code })}
            </p>
          ) : (
            <p className="text-sm font-body text-charcoal/60">{t('lockbox.available')}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <a
            href={`https://wa.me/66990022486?text=${encodeURIComponent(`Hi, my booking code is ${code}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-body font-medium"
          >
            {t('whatsapp')}
          </a>

          <AddToCalendarButtons
            icsUrl={`${baseUrl}/api/calendar/booking/${code}`}
            googleUrl={googleCalendarUrl}
            appleLabel={tCal('addToApple')}
            googleLabel={tCal('addToGoogle')}
          />

          {['confirmed', 'pending'].includes(reservation.status) && (
            <CancelButton code={code} cancelLabel={t('cancel')} confirmLabel={t('cancelConfirm')} />
          )}
        </div>
      </div>
    </main>
  )
}

function CancelButton({
  code,
  cancelLabel,
  confirmLabel,
}: {
  code: string
  cancelLabel: string
  confirmLabel: string
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="md" className="w-full">
          {cancelLabel}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel reservation</AlertDialogTitle>
          <AlertDialogDescription>{confirmLabel}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep booking</AlertDialogCancel>
          <form
            action={async () => {
              'use server'
              await cancelReservation(code, 'guest')
            }}
          >
            <AlertDialogAction type="submit" className="bg-error hover:bg-error/90 border-0">
              Yes, cancel
            </AlertDialogAction>
          </form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

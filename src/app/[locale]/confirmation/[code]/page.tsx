import { hostel } from '@/lib/hostel'
import { getGuestSession } from '@/server/guest-auth'
import { Link } from '@/lib/i18n'
import { siteUrl } from '@/lib/site-url'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getDb } from '@/lib/db'
import { reservations, guests, reservationBeds, beds, lockboxCodes } from '@db/schema'
import { eq } from 'drizzle-orm'
import { formatDate, formatThb } from '@/lib/utils'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { CancelButton } from './CancelButton'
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
  const session = await getGuestSession()
  const owner = session?.email.toLowerCase() === guest.email.toLowerCase()
  const nav = await getTranslations({ locale, namespace: 'nav' })

  const reservedBeds = await db
    .select({ label: beds.label })
    .from(reservationBeds)
    .innerJoin(beds, eq(reservationBeds.bedId, beds.id))
    .where(eq(reservationBeds.reservationId, reservation.id))

  const uniqueBedLabels = [...new Set(reservedBeds.map((b) => b.label))].join(', ')

  const now = new Date()
  const checkInDate = new Date(`${reservation.checkIn}T${hostel.checkIn}:00+07:00`)
  const hoursUntilCheckin = (checkInDate.getTime() - now.getTime()) / 3_600_000
  const showLockbox = hoursUntilCheckin <= 24 && hoursUntilCheckin >= 0

  const codes = owner && showLockbox && reservation.status === 'confirmed'
    ? await db.select({ code: lockboxCodes.code, label: beds.label })
        .from(lockboxCodes)
        .innerJoin(beds, eq(beds.id, lockboxCodes.bedId))
        .where(eq(lockboxCodes.reservationId, reservation.id))
    : []

  const isPendingApproval = reservation.status === 'pending_owner_approval'
  const isConfirmed = reservation.status === 'confirmed'
  const isCancelled = reservation.status === 'cancelled'

  const statusVariant =
    isConfirmed ? 'success'
    : isPendingApproval ? 'pending'
    : isCancelled ? 'error'
    : 'pending'

  const tCal = await getTranslations({ locale, namespace: 'calendar' })
  const calCheckIn = new Date(`${reservation.checkIn}T${hostel.checkIn}:00+07:00`)
  const calCheckOut = new Date(`${reservation.checkOut}T${hostel.checkOut}:00+07:00`)
  const baseUrl = siteUrl()
  const googleCalendarUrl = generateGoogleCalendarUrl({
    title: `${hostel.name} — ${code}`,
    start: calCheckIn,
    end: calCheckOut,
    location: hostel.address(locale),
    description: `Confirmation: ${code}\n${hostel.whatsapp}`,
  })

  const ownerWhatsapp = process.env.OWNER_WHATSAPP_NUMBER ?? hostel.e164
  const waNumber = ownerWhatsapp.replace(/[^0-9]/g, '')

  return (
    <main className="min-h-[100dvh] bg-cream px-5 py-16">
      <div className="max-w-lg mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-4" aria-hidden="true">
            {isConfirmed
              ? <CheckCircle2 className="w-14 h-14 text-success" strokeWidth={1.5} />
              : isPendingApproval
                ? <Clock className="w-14 h-14 text-gold" strokeWidth={1.5} />
                : <XCircle className="w-14 h-14 text-error" strokeWidth={1.5} />
            }
          </div>
          <h1 className="font-display text-3xl text-brown mb-2">
            {isPendingApproval ? t('pendingTitle') : t('title')}
          </h1>
          {owner ? (
            <p className="font-body text-charcoal/90">{t('subtitle', { email: guest.email })}</p>
          ) : (
            <Link href="/guest/login" className="block text-brown underline">{nav('signIn')}</Link>
          )}
          <Badge variant={statusVariant} className="mt-3">
            {isPendingApproval
              ? t('status.pending_owner_approval')
              : t(`status.${reservation.status}` as 'status.confirmed' | 'status.pending' | 'status.cancelled')}
          </Badge>
        </div>

        <KranokDivider />

        {/* Pending owner approval — special messaging */}
        {isPendingApproval && (
          <div className="bg-gold/10 border border-gold/30 rounded-2xl p-5 space-y-2 text-sm font-body">
            <p className="text-charcoal/80 leading-relaxed">{t('pendingBody')}</p>
            <p className="text-charcoal/90">{t('pendingCashNote')}</p>
          </div>
        )}

        {/* Cancelled with owner rejection note */}
        {isCancelled && reservation.ownerDecisionNote && (
          <div className="bg-error/5 border border-error/20 rounded-2xl p-5 text-sm font-body">
            <p className="text-error/80 font-medium mb-1">{t('rejectionNote')}</p>
            <p className="text-charcoal/90">{reservation.ownerDecisionNote}</p>
          </div>
        )}

        {/* Reservation details */}
        <div className="bg-cream rounded-2xl border border-sand/50 shadow-card p-6 space-y-4">
          <div className="flex justify-between items-start">
            <span className="text-sm font-body text-charcoal/90">{t('code')}</span>
            <span className="font-mono text-lg font-bold text-brown tracking-widest">{code}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm font-body">
            <div>
              <p className="text-charcoal/90 mb-0.5">{t('checkin')}</p>
              <p className="font-medium text-charcoal">{formatDate(reservation.checkIn, locale)}</p>
            </div>
            <div>
              <p className="text-charcoal/90 mb-0.5">{t('checkout')}</p>
              <p className="font-medium text-charcoal">{formatDate(reservation.checkOut, locale)}</p>
            </div>
          </div>

          <div className="text-sm font-body">
            <p className="text-charcoal/90 mb-0.5">{t('beds')}</p>
            <p className="font-medium text-charcoal">{uniqueBedLabels}</p>
          </div>

          <div className="pt-3 border-t border-sand flex justify-between text-sm font-body">
            <span className="text-charcoal/90">{t('total')}</span>
            <span className="font-medium text-charcoal">{formatThb(reservation.totalThb)}</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-charcoal/90">{t('payOnArrival')}</span>
            <span className="text-terracotta font-medium">{formatThb(reservation.totalThb)}</span>
          </div>
        </div>

        {isConfirmed && <p className="text-sm text-charcoal">{t('pendingCashNote')}</p>}

        {/* Lockbox — only shown on confirmed reservations */}
        {isConfirmed && (
          <div className="bg-gold/10 border border-gold/30 rounded-2xl p-5">
            <h2 className="font-display text-lg text-brown mb-2">{t('lockbox.title')}</h2>
            {codes.length ? (
              codes.map(box => (
                <p key={box.label} className="font-mono text-2xl text-brown font-bold tracking-widest">
                  {box.label} · {t('lockbox.reveal', { code: box.code })}
                </p>
              ))
            ) : (
              <p className="text-sm font-body text-charcoal/90">{t('lockbox.available')}</p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hi, my booking code is ${code}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-body font-medium"
          >
            {t('whatsapp')}
          </a>

          {isConfirmed && (
            <AddToCalendarButtons
              icsUrl={`${baseUrl}/api/calendar/booking/${code}`}
              googleUrl={googleCalendarUrl}
              appleLabel={tCal('addToApple')}
              googleLabel={tCal('addToGoogle')}
            />
          )}

          {owner && ['confirmed', 'pending', 'pending_owner_approval'].includes(reservation.status) && (
            <CancelButton
              code={code}
              cancelLabel={t('cancel')}
              confirmLabel={t('cancelConfirm')}
              titleLabel={t('cancelTitle')}
              keepLabel={t('cancelKeep')}
              confirmButtonLabel={t('cancelConfirmButton')}
              tooLateLabel={t('cancelTooLate')}
            />
          )}
        </div>
      </div>
    </main>
  )
}


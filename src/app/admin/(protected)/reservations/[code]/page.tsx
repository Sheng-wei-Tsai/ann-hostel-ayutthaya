import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getDb } from '@/lib/db'
import {
  reservations,
  guests,
  reservationBeds,
  beds,
  rooms,
} from '@db/schema'
import { eq } from 'drizzle-orm'
import { Badge } from '@/components/ui/badge'
import { ReservationActions } from './ReservationActions'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  return { title: `Reservation ${code}` }
}

export default async function AdminReservationDetailPage({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const db = getDb()

  const [reservation] = await db
    .select()
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .where(eq(reservations.code, code))
    .limit(1)

  if (!reservation) notFound()

  const res = reservation.reservations
  const guest = reservation.guests

  const bedRows = await db
    .select({
      bedId: reservationBeds.bedId,
      night: reservationBeds.night,
      label: beds.label,
      roomCode: rooms.code,
    })
    .from(reservationBeds)
    .innerJoin(beds, eq(beds.id, reservationBeds.bedId))
    .innerJoin(rooms, eq(rooms.id, beds.roomId))
    .where(eq(reservationBeds.reservationId, res.id))
    .orderBy(reservationBeds.night)

  // Unique bed labels
  const uniqueBeds = [...new Map(bedRows.map((b) => [b.bedId, b])).values()]

  const STATUS_BADGE: Record<string, React.ComponentProps<typeof Badge>['variant']> = {
    pending: 'pending',
    pending_owner_approval: 'pending',
    confirmed: 'success',
    cancelled: 'error',
    noshow: 'error',
    checkedin: 'celadon',
    checkedout: 'default',
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/reservations"
          className="text-xs font-body text-charcoal/40 hover:text-charcoal transition-colors"
        >
          ← Reservations
        </Link>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl text-brown font-mono">{res.code}</h1>
          <p className="text-xs font-body text-charcoal/40 mt-1">
            Created {new Date(res.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Bangkok' })}
          </p>
        </div>
        <Badge variant={STATUS_BADGE[res.status] ?? 'default'} className="text-sm">
          {res.status}
        </Badge>
      </div>

      {/* Guest */}
      <Section title="Guest">
        <Row label="Name" value={guest.fullName} />
        <Row label="Email" value={guest.email} />
        <Row label="Phone" value={guest.phone ?? '—'} />
        <Row label="Country" value={guest.country ?? '—'} />
        <Row label="Gender" value={guest.gender} />
        <Row label="ID last 4" value={guest.idDocumentLast4 ?? '—'} />
      </Section>

      {/* Stay */}
      <Section title="Stay">
        <Row label="Check-in" value={res.checkIn} />
        <Row label="Check-out" value={res.checkOut} />
        <Row label="Beds" value={uniqueBeds.map((b) => `${b.roomCode} ${b.label}`).join(', ')} />
        <Row label="Total" value={`฿${res.totalThb.toLocaleString()} (cash on arrival)`} />
        {res.ownerDecisionAt && (
          <Row label="Decision at" value={new Date(res.ownerDecisionAt).toLocaleString('en-GB', { timeZone: 'Asia/Bangkok' })} />
        )}
        {res.ownerDecisionNote && (
          <Row label="Rejection note" value={res.ownerDecisionNote} />
        )}
      </Section>

      {/* Notes */}
      {res.notes && (
        <Section title="Notes">
          <p className="font-body text-sm text-charcoal/70 whitespace-pre-wrap">{res.notes}</p>
        </Section>
      )}

      {/* Actions */}
      <Section title="Actions">
        <ReservationActions reservation={res} />
      </Section>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-sand bg-cream overflow-hidden">
      <div className="px-5 py-3 bg-sand/20 border-b border-sand">
        <h2 className="font-display text-sm text-brown">{title}</h2>
      </div>
      <div className="p-5 space-y-3">{children}</div>
    </div>
  )
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="flex items-start gap-4 text-sm font-body">
      <span className="w-28 shrink-0 text-charcoal/50">{label}</span>
      <span className={`text-charcoal ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { getDb } from '@/lib/db'
import { reservations, guests, reservationBeds, beds, rooms } from '@db/schema'
import { eq, and, gte, lte, inArray, sql } from 'drizzle-orm'
import { Badge } from '@/components/ui/badge'
import { CalendarDays, Users, BedDouble, TrendingUp } from 'lucide-react'

export const metadata: Metadata = { title: 'Dashboard' }

const BANGKOK = 'Asia/Bangkok'

function todayBangkok(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: BANGKOK })
}

async function getDashboardData() {
  const today = todayBangkok()
  const db = getDb()

  const [todayArrivals, todayDepartures, occupiedTonight, recentReservations] =
    await Promise.all([
      // Check-ins today
      db
        .select({
          id: reservations.id,
          code: reservations.code,
          status: reservations.status,
          guestName: guests.fullName,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
        })
        .from(reservations)
        .innerJoin(guests, eq(guests.id, reservations.guestId))
        .where(
          and(
            eq(reservations.checkIn, today),
            inArray(reservations.status, ['confirmed', 'checkedin']),
          ),
        )
        .orderBy(reservations.code),

      // Check-outs today
      db
        .select({
          id: reservations.id,
          code: reservations.code,
          status: reservations.status,
          guestName: guests.fullName,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
        })
        .from(reservations)
        .innerJoin(guests, eq(guests.id, reservations.guestId))
        .where(
          and(
            eq(reservations.checkOut, today),
            inArray(reservations.status, ['confirmed', 'checkedin', 'checkedout']),
          ),
        )
        .orderBy(reservations.code),

      // Beds occupied tonight (distinct bed count)
      db
        .select({ count: sql<number>`count(distinct ${reservationBeds.bedId})` })
        .from(reservationBeds)
        .innerJoin(reservations, eq(reservations.id, reservationBeds.reservationId))
        .where(
          and(
            eq(reservationBeds.night, today),
            inArray(reservations.status, ['confirmed', 'checkedin']),
          ),
        ),

      // Recent 10 reservations
      db
        .select({
          id: reservations.id,
          code: reservations.code,
          status: reservations.status,
          guestName: guests.fullName,
          checkIn: reservations.checkIn,
          checkOut: reservations.checkOut,
          totalThb: reservations.totalThb,
          createdAt: reservations.createdAt,
        })
        .from(reservations)
        .innerJoin(guests, eq(guests.id, reservations.guestId))
        .orderBy(sql`${reservations.createdAt} desc`)
        .limit(10),
    ])

  const occupied = Number(occupiedTonight[0]?.count ?? 0)

  return { todayArrivals, todayDepartures, occupied, recentReservations }
}

const STATUS_BADGE: Record<
  string,
  React.ComponentProps<typeof Badge>['variant']
> = {
  pending: 'pending',
  confirmed: 'success',
  cancelled: 'error',
  noshow: 'error',
  checkedin: 'celadon',
  checkedout: 'default',
}

export default async function AdminDashboardPage() {
  const { todayArrivals, todayDepartures, occupied, recentReservations } =
    await getDashboardData()

  const totalBeds = 8

  return (
    <div className="space-y-8 max-w-5xl">
      <h1 className="font-display text-2xl text-brown">Dashboard</h1>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<CalendarDays size={20} />}
          label="Arrivals today"
          value={todayArrivals.length}
          color="text-celadon"
        />
        <StatCard
          icon={<CalendarDays size={20} />}
          label="Departures today"
          value={todayDepartures.length}
          color="text-terracotta"
        />
        <StatCard
          icon={<BedDouble size={20} />}
          label="Beds tonight"
          value={`${occupied} / ${totalBeds}`}
          color="text-brown"
        />
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Occupancy"
          value={`${Math.round((occupied / totalBeds) * 100)}%`}
          color="text-gold"
        />
      </div>

      {/* Today's arrivals */}
      {todayArrivals.length > 0 && (
        <section>
          <h2 className="font-display text-lg text-brown mb-3">Today&apos;s Arrivals</h2>
          <div className="rounded-xl border border-sand overflow-hidden bg-white">
            <table className="w-full text-sm font-body">
              <thead className="bg-sand/30 border-b border-sand">
                <tr>
                  <Th>Code</Th>
                  <Th>Guest</Th>
                  <Th>Check-out</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {todayArrivals.map((r) => (
                  <tr key={r.id} className="border-b border-sand/50 last:border-0">
                    <Td>
                      <Link
                        href={`/admin/reservations/${r.code}`}
                        className="text-brown hover:underline font-mono text-xs"
                      >
                        {r.code}
                      </Link>
                    </Td>
                    <Td>{r.guestName}</Td>
                    <Td>{r.checkOut}</Td>
                    <Td>
                      <Badge variant={STATUS_BADGE[r.status] ?? 'default'}>
                        {r.status}
                      </Badge>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Recent reservations */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg text-brown">Recent Reservations</h2>
          <Link
            href="/admin/reservations"
            className="text-xs font-body text-celadon hover:text-brown transition-colors"
          >
            View all →
          </Link>
        </div>
        <div className="rounded-xl border border-sand overflow-hidden bg-white">
          <table className="w-full text-sm font-body">
            <thead className="bg-sand/30 border-b border-sand">
              <tr>
                <Th>Code</Th>
                <Th>Guest</Th>
                <Th>Check-in</Th>
                <Th>Check-out</Th>
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {recentReservations.map((r) => (
                <tr key={r.id} className="border-b border-sand/50 last:border-0 hover:bg-sand/10 transition-colors">
                  <Td>
                    <Link
                      href={`/admin/reservations/${r.code}`}
                      className="text-brown hover:underline font-mono text-xs"
                    >
                      {r.code}
                    </Link>
                  </Td>
                  <Td>{r.guestName}</Td>
                  <Td>{r.checkIn}</Td>
                  <Td>{r.checkOut}</Td>
                  <Td className="text-right tabular-nums">฿{r.totalThb.toLocaleString()}</Td>
                  <Td>
                    <Badge variant={STATUS_BADGE[r.status] ?? 'default'}>
                      {r.status}
                    </Badge>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  color: string
}) {
  return (
    <div className="p-5 rounded-xl bg-white border border-sand/50 shadow-card">
      <div className={`${color} mb-2`}>{icon}</div>
      <p className="font-display text-2xl text-charcoal">{value}</p>
      <p className="text-xs font-body text-charcoal/50 mt-1">{label}</p>
    </div>
  )
}

function Th({
  children,
  className = '',
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <th
      className={`px-4 py-3 text-left text-xs font-body font-semibold text-charcoal/50 uppercase tracking-wide ${className}`}
    >
      {children}
    </th>
  )
}

function Td({
  children,
  className = '',
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <td className={`px-4 py-3 text-charcoal ${className}`}>{children}</td>
  )
}

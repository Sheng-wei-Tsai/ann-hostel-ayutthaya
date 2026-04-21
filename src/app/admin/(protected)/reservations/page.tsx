import type { Metadata } from 'next'
import Link from 'next/link'
import { getDb } from '@/lib/db'
import { reservations, guests } from '@db/schema'
import { eq, desc, ilike, sql } from 'drizzle-orm'
import { Badge } from '@/components/ui/badge'

export const metadata: Metadata = { title: 'Reservations' }

const STATUS_BADGE: Record<string, React.ComponentProps<typeof Badge>['variant']> = {
  pending: 'pending',
  confirmed: 'success',
  cancelled: 'error',
  noshow: 'error',
  checkedin: 'celadon',
  checkedout: 'default',
}

export default async function AdminReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>
}) {
  const { q, status, page } = await searchParams
  const pageNum = Math.max(1, parseInt(page ?? '1', 10))
  const limit = 20
  const offset = (pageNum - 1) * limit
  const db = getDb()

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const filters: unknown[] = []

  const rows = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      guestName: guests.fullName,
      guestEmail: guests.email,
      checkIn: reservations.checkIn,
      checkOut: reservations.checkOut,
      totalThb: reservations.totalThb,
      createdAt: reservations.createdAt,
    })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .orderBy(desc(reservations.createdAt))
    .limit(limit)
    .offset(offset)

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-brown">Reservations</h1>
      </div>

      <div className="rounded-xl border border-sand overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-body">
            <thead className="bg-sand/30 border-b border-sand">
              <tr>
                <Th>Code</Th>
                <Th>Guest</Th>
                <Th>Email</Th>
                <Th>Check-in</Th>
                <Th>Check-out</Th>
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-sand/50 last:border-0 hover:bg-sand/10 transition-colors"
                >
                  <Td>
                    <Link
                      href={`/admin/reservations/${r.code}`}
                      className="text-brown hover:underline font-mono text-xs"
                    >
                      {r.code}
                    </Link>
                  </Td>
                  <Td>{r.guestName}</Td>
                  <Td className="text-charcoal/50 text-xs">{r.guestEmail}</Td>
                  <Td>{r.checkIn}</Td>
                  <Td>{r.checkOut}</Td>
                  <Td className="text-right tabular-nums">฿{r.totalThb.toLocaleString()}</Td>
                  <Td>
                    <Badge variant={STATUS_BADGE[r.status] ?? 'default'}>{r.status}</Badge>
                  </Td>
                  <Td className="text-charcoal/40 text-xs tabular-nums">
                    {new Date(r.createdAt).toLocaleDateString('en-CA')}
                  </Td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-charcoal/40 font-body">
                    No reservations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm font-body text-charcoal/50">
        <span>Page {pageNum}</span>
        <div className="flex gap-2">
          {pageNum > 1 && (
            <Link
              href={`/admin/reservations?page=${pageNum - 1}`}
              className="px-3 py-1 rounded border border-sand hover:border-brown/40 transition-colors"
            >
              ← Prev
            </Link>
          )}
          {rows.length === limit && (
            <Link
              href={`/admin/reservations?page=${pageNum + 1}`}
              className="px-3 py-1 rounded border border-sand hover:border-brown/40 transition-colors"
            >
              Next →
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

function Th({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      className={`px-4 py-3 text-left text-xs font-body font-semibold text-charcoal/50 uppercase tracking-wide ${className}`}
    >
      {children}
    </th>
  )
}

function Td({ children, className = '' }: { children?: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-3 text-charcoal ${className}`}>{children}</td>
}

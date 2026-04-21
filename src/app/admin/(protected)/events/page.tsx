import type { Metadata } from 'next'
import Link from 'next/link'
import { getDb } from '@/lib/db'
import { curatedEvents } from '@db/schema'
import { desc, sql } from 'drizzle-orm'
import { Plus } from 'lucide-react'

export const metadata: Metadata = { title: 'Curated Events' }

const CATEGORY_BADGE: Record<string, string> = {
  festival: 'bg-terracotta/10 text-terracotta',
  market: 'bg-gold/20 text-brown',
  concert: 'bg-celadon/20 text-celadon',
  food: 'bg-sand text-charcoal',
  cultural: 'bg-brown/10 text-brown',
  sports: 'bg-charcoal/10 text-charcoal',
}

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const { page } = await searchParams
  const pageNum = Math.max(1, parseInt(page ?? '1', 10))
  const limit = 25
  const offset = (pageNum - 1) * limit

  const db = getDb()
  const rows = await db
    .select({
      id: curatedEvents.id,
      titleEn: curatedEvents.titleEn,
      venue: curatedEvents.venue,
      city: curatedEvents.city,
      eventDate: curatedEvents.eventDate,
      category: curatedEvents.category,
      source: curatedEvents.source,
      active: curatedEvents.active,
    })
    .from(curatedEvents)
    .orderBy(desc(curatedEvents.eventDate))
    .limit(limit)
    .offset(offset)

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl text-brown">Curated Events</h1>
        <Link
          href="/admin/events/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brown text-cream text-sm font-body hover:bg-brown/90 transition-colors"
        >
          <Plus size={16} />
          New Event
        </Link>
      </div>

      <div className="rounded-xl border border-sand overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm font-body">
            <thead className="bg-sand/30 border-b border-sand">
              <tr>
                <Th>Title</Th>
                <Th>Venue / City</Th>
                <Th>Date</Th>
                <Th>Category</Th>
                <Th>Source</Th>
                <Th>Status</Th>
                <Th></Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-sand/50 last:border-0 hover:bg-sand/10 transition-colors"
                >
                  <Td>
                    <span className="font-medium text-charcoal">{r.titleEn}</span>
                  </Td>
                  <Td className="text-charcoal/60 text-xs">
                    {r.venue ? `${r.venue}, ` : ''}{r.city}
                  </Td>
                  <Td className="tabular-nums text-xs">
                    {new Date(r.eventDate).toLocaleDateString('en-CA', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'Asia/Bangkok',
                    })}
                  </Td>
                  <Td>
                    {r.category && (
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${CATEGORY_BADGE[r.category] ?? 'bg-sand text-charcoal'}`}
                      >
                        {r.category}
                      </span>
                    )}
                  </Td>
                  <Td className="text-xs text-charcoal/50 capitalize">{r.source}</Td>
                  <Td>
                    <span
                      className={`inline-block w-2 h-2 rounded-full ${r.active ? 'bg-celadon' : 'bg-charcoal/20'}`}
                      title={r.active ? 'Active' : 'Inactive'}
                    />
                  </Td>
                  <Td>
                    <Link
                      href={`/admin/events/${r.id}/edit`}
                      className="text-xs text-celadon hover:text-brown transition-colors"
                    >
                      Edit
                    </Link>
                  </Td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-charcoal/40 font-body">
                    No events yet.{' '}
                    <Link href="/admin/events/new" className="text-celadon hover:underline">
                      Create one
                    </Link>
                    .
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm font-body text-charcoal/50">
        <span>Page {pageNum}</span>
        <div className="flex gap-2">
          {pageNum > 1 && (
            <Link
              href={`/admin/events?page=${pageNum - 1}`}
              className="px-3 py-1 rounded border border-sand hover:border-brown/40 transition-colors"
            >
              ← Prev
            </Link>
          )}
          {rows.length === limit && (
            <Link
              href={`/admin/events?page=${pageNum + 1}`}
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

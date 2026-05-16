import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { ChevronLeft } from 'lucide-react'
import { getDb } from '@/lib/db'
import { curatedEvents } from '@db/schema'
import { EventForm } from '../../new/EventForm'
import { DeleteButton } from './DeleteButton'
import { updateCuratedEvent } from '@/server/actions/updateCuratedEvent'
import { deleteCuratedEvent } from '@/server/actions/deleteCuratedEvent'

export const metadata: Metadata = { title: 'Edit Event' }

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const eventId = parseInt(id, 10)

  if (isNaN(eventId)) notFound()

  const db = getDb()
  const [event] = await db
    .select()
    .from(curatedEvents)
    .where(eq(curatedEvents.id, eventId))
    .limit(1)

  if (!event) notFound()

  // Format date for datetime-local input (strip Z, trim to minutes)
  function toDatetimeLocal(d: Date | null | undefined): string | undefined {
    if (!d) return undefined
    return new Date(d).toISOString().slice(0, 16)
  }

  const defaultValues = {
    id: event.id,
    titleEn: event.titleEn,
    titleTh: event.titleTh,
    titleZh: event.titleZh,
    descriptionEn: event.descriptionEn,
    descriptionTh: event.descriptionTh,
    descriptionZh: event.descriptionZh,
    venue: event.venue,
    city: event.city,
    eventDate: toDatetimeLocal(event.eventDate),
    endDate: toDatetimeLocal(event.endDate),
    imageUrl: event.imageUrl ?? undefined,
    ticketUrl: event.ticketUrl ?? undefined,
    priceMin: event.priceMin ?? undefined,
    category: event.category ?? undefined,
    active: event.active,
  }

  const hiddenIdField = (
    <input type="hidden" name="id" value={event.id} />
  )

  const activeToggle = (
    <fieldset className="mb-4">
      <label className="inline-flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          name="active"
          value="true"
          defaultChecked={event.active}
          className="rounded border-sand text-brown focus:ring-brown/30"
        />
        <span className="text-sm font-body text-charcoal/70">Active (visible on public site)</span>
      </label>
    </fieldset>
  )

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/events"
            className="text-charcoal/40 hover:text-brown transition-colors"
            aria-label="Back to events"
          >
            <ChevronLeft size={20} />
          </Link>
          <h1 className="font-display text-2xl text-brown">Edit Event</h1>
        </div>
        <DeleteButton id={event.id} action={deleteCuratedEvent} />
      </div>

      <div className="bg-cream rounded-xl border border-sand p-6">
        <EventForm
          action={updateCuratedEvent}
          defaultValues={defaultValues}
          submitLabel="Save Changes"
          extraFields={
            <>
              {hiddenIdField}
              {activeToggle}
            </>
          }
        />
      </div>
    </div>
  )
}

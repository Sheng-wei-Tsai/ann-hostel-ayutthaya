import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { EventForm } from './EventForm'
import { createCuratedEvent } from '@/server/actions/createCuratedEvent'

export const metadata: Metadata = { title: 'New Event' }

export default function NewEventPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/events"
          className="text-charcoal/40 hover:text-brown transition-colors"
          aria-label="Back to events"
        >
          <ChevronLeft size={20} />
        </Link>
        <h1 className="font-display text-2xl text-brown">New Event</h1>
      </div>

      <div className="bg-cream rounded-xl border border-sand p-6">
        <EventForm action={createCuratedEvent} submitLabel="Create Event" />
      </div>
    </div>
  )
}

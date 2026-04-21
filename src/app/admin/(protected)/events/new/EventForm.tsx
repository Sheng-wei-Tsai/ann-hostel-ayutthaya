'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

type ActionResult = { ok: boolean; error?: string; id?: number }

const CATEGORIES = ['festival', 'market', 'concert', 'food', 'cultural', 'sports'] as const

interface EventFormProps {
  action: (prev: unknown, formData: FormData) => Promise<ActionResult>
  defaultValues?: {
    id?: number
    titleEn?: string
    titleTh?: string
    titleZh?: string
    descriptionEn?: string
    descriptionTh?: string
    descriptionZh?: string
    venue?: string
    city?: string
    eventDate?: string
    endDate?: string
    imageUrl?: string
    ticketUrl?: string
    priceMin?: number
    category?: string
    active?: boolean
  }
  submitLabel?: string
  cancelHref?: string
  extraFields?: React.ReactNode
}

export function EventForm({
  action,
  defaultValues = {},
  submitLabel = 'Create Event',
  cancelHref = '/admin/events',
  extraFields,
}: EventFormProps) {
  const initialState: ActionResult = { ok: false }
  const [state, formAction, isPending] = useActionState(action, initialState)
  const router = useRouter()

  useEffect(() => {
    if (state.ok) {
      router.push('/admin/events')
    }
  }, [state.ok, router])

  return (
    <form action={formAction} className="space-y-8 max-w-3xl">
      {state.error && (
        <div className="p-4 rounded-lg bg-terracotta/10 border border-terracotta/20 text-sm text-terracotta font-body">
          {state.error}
        </div>
      )}

      {extraFields}

      {/* English (required) */}
      <fieldset className="space-y-4">
        <legend className="font-display text-lg text-brown">English (required)</legend>
        <div>
          <label htmlFor="titleEn" className="block text-sm font-body text-charcoal/70 mb-1">
            Title
          </label>
          <input
            id="titleEn"
            name="titleEn"
            required
            defaultValue={defaultValues.titleEn}
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
        <div>
          <label htmlFor="descriptionEn" className="block text-sm font-body text-charcoal/70 mb-1">
            Description
          </label>
          <textarea
            id="descriptionEn"
            name="descriptionEn"
            rows={4}
            defaultValue={defaultValues.descriptionEn}
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
      </fieldset>

      {/* Thai */}
      <fieldset className="space-y-4">
        <legend className="font-display text-lg text-brown">Thai (ภาษาไทย)</legend>
        <div>
          <label htmlFor="titleTh" className="block text-sm font-body text-charcoal/70 mb-1">
            Title
          </label>
          <input
            id="titleTh"
            name="titleTh"
            defaultValue={defaultValues.titleTh}
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
        <div>
          <label htmlFor="descriptionTh" className="block text-sm font-body text-charcoal/70 mb-1">
            Description
          </label>
          <textarea
            id="descriptionTh"
            name="descriptionTh"
            rows={4}
            defaultValue={defaultValues.descriptionTh}
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
      </fieldset>

      {/* Chinese */}
      <fieldset className="space-y-4">
        <legend className="font-display text-lg text-brown">Chinese (中文)</legend>
        <div>
          <label htmlFor="titleZh" className="block text-sm font-body text-charcoal/70 mb-1">
            Title
          </label>
          <input
            id="titleZh"
            name="titleZh"
            defaultValue={defaultValues.titleZh}
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
        <div>
          <label htmlFor="descriptionZh" className="block text-sm font-body text-charcoal/70 mb-1">
            Description
          </label>
          <textarea
            id="descriptionZh"
            name="descriptionZh"
            rows={4}
            defaultValue={defaultValues.descriptionZh}
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
      </fieldset>

      {/* Event details */}
      <fieldset className="space-y-4">
        <legend className="font-display text-lg text-brown">Event Details</legend>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="eventDate" className="block text-sm font-body text-charcoal/70 mb-1">
              Start Date &amp; Time (ICT)
            </label>
            <input
              id="eventDate"
              name="eventDate"
              type="datetime-local"
              required
              defaultValue={defaultValues.eventDate?.replace('Z', '').slice(0, 16)}
              className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
            />
            <p className="text-xs text-charcoal/40 mt-1">Enter time in Asia/Bangkok (ICT, UTC+7)</p>
          </div>
          <div>
            <label htmlFor="endDate" className="block text-sm font-body text-charcoal/70 mb-1">
              End Date &amp; Time (optional)
            </label>
            <input
              id="endDate"
              name="endDate"
              type="datetime-local"
              defaultValue={defaultValues.endDate?.replace('Z', '').slice(0, 16)}
              className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="venue" className="block text-sm font-body text-charcoal/70 mb-1">
              Venue
            </label>
            <input
              id="venue"
              name="venue"
              defaultValue={defaultValues.venue}
              className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
            />
          </div>
          <div>
            <label htmlFor="city" className="block text-sm font-body text-charcoal/70 mb-1">
              City
            </label>
            <input
              id="city"
              name="city"
              defaultValue={defaultValues.city ?? 'Ayutthaya'}
              className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="category" className="block text-sm font-body text-charcoal/70 mb-1">
              Category
            </label>
            <select
              id="category"
              name="category"
              defaultValue={defaultValues.category ?? ''}
              className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
            >
              <option value="">— None —</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="capitalize">
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="priceMin" className="block text-sm font-body text-charcoal/70 mb-1">
              Min Price (THB, optional)
            </label>
            <input
              id="priceMin"
              name="priceMin"
              type="number"
              min="0"
              defaultValue={defaultValues.priceMin}
              className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ticketUrl" className="block text-sm font-body text-charcoal/70 mb-1">
            Ticket URL (optional)
          </label>
          <input
            id="ticketUrl"
            name="ticketUrl"
            type="url"
            defaultValue={defaultValues.ticketUrl ?? ''}
            placeholder="https://..."
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>

        <div>
          <label htmlFor="imageUrl" className="block text-sm font-body text-charcoal/70 mb-1">
            Image URL (optional)
          </label>
          <input
            id="imageUrl"
            name="imageUrl"
            type="url"
            defaultValue={defaultValues.imageUrl ?? ''}
            placeholder="https://..."
            className="w-full rounded-lg border border-sand px-3 py-2 text-sm font-body text-charcoal focus:outline-none focus:ring-2 focus:ring-brown/30"
          />
        </div>
      </fieldset>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2 rounded-lg bg-brown text-cream text-sm font-body hover:bg-brown/90 transition-colors disabled:opacity-50"
        >
          {isPending ? 'Saving…' : submitLabel}
        </button>
        <Link
          href={cancelHref}
          className="px-6 py-2 rounded-lg border border-sand text-sm font-body text-charcoal/60 hover:border-brown/40 transition-colors"
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}

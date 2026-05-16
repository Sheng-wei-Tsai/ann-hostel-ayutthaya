'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { saveGuestFlight } from '@/server/actions/saveGuestFlight'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const FLIGHT_RE = /^[A-Z]{2,3}\d{1,4}[A-Z]?$/i

function getTomorrowDate() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().split('T')[0] ?? ''
}

function getTodayDate() {
  return new Date().toISOString().split('T')[0] ?? ''
}

export function SaveFlightForm() {
  const t = useTranslations('events.saveFlight')
  const [state, action, pending] = useActionState(saveGuestFlight, null)

  return (
    <div className="bg-cream rounded-2xl border border-sand shadow-card p-5">
      <h3 className="font-display text-lg text-brown mb-4">{t('title')}</h3>
      {state?.ok && (
        <p role="status" className="mb-4 text-sm font-body text-celadon bg-celadon/10 rounded-lg px-3 py-2">
          {t('success')}
        </p>
      )}
      {state?.ok === false && (
        <p role="alert" className="mb-4 text-sm font-body text-error bg-error/10 rounded-lg px-3 py-2">
          {state.error}
        </p>
      )}
      <form action={action} className="space-y-3">
        <div>
          <label
            htmlFor="sf-flightNumber"
            className="text-sm font-body font-medium text-charcoal block mb-1"
          >
            {t('flightNumber')} <span className="text-error" aria-hidden>*</span>
          </label>
          <input
            id="sf-flightNumber"
            name="flightNumber"
            type="text"
            placeholder="TG203"
            required
            pattern={FLIGHT_RE.source}
            autoCapitalize="characters"
            className="flex h-10 w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal placeholder:text-charcoal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="sf-arrivalDate"
              className="text-sm font-body font-medium text-charcoal block mb-1"
            >
              {t('arrivalDate')} <span className="text-error" aria-hidden>*</span>
            </label>
            <input
              id="sf-arrivalDate"
              name="arrivalDate"
              type="date"
              defaultValue={getTomorrowDate()}
              min={getTodayDate()}
              required
              className="flex h-10 w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown"
            />
          </div>

          <div>
            <label
              htmlFor="sf-arrivalAirport"
              className="text-sm font-body font-medium text-charcoal block mb-1"
            >
              {t('airport')} <span className="text-error" aria-hidden>*</span>
            </label>
            <select
              id="sf-arrivalAirport"
              name="arrivalAirport"
              defaultValue="BKK"
              required
              className="flex h-10 w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown"
            >
              <option value="BKK">Suvarnabhumi (BKK)</option>
              <option value="DMK">Don Mueang (DMK)</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="sf-notes"
            className="text-sm font-body font-medium text-charcoal block mb-1"
          >
            {t('notes')}
          </label>
          <input
            id="sf-notes"
            name="notes"
            type="text"
            maxLength={200}
            className="flex h-10 w-full rounded-lg border border-sand bg-cream px-3 py-2 text-sm font-body text-charcoal placeholder:text-charcoal/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown"
          />
        </div>

        <Button
          type="submit"
          size="sm"
          disabled={pending}
          className={cn('w-full', pending && 'opacity-60')}
        >
          {pending ? '…' : t('submit')}
        </Button>
      </form>
    </div>
  )
}

import { CalendarDays } from 'lucide-react'
import type { ScheduledFlight } from '@db/schema'
import { generateGoogleCalendarUrl } from '@/lib/calendar'

interface ScheduledFlightCardProps {
  flight: ScheduledFlight
}

function formatArrival(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
  }).format(date)
}

const STATUS_STYLE: Record<string, string> = {
  scheduled: 'bg-celadon/20 text-celadon',
  active: 'bg-gold/20 text-brown',
  landed: 'bg-sand text-charcoal/60',
  cancelled: 'bg-terracotta/10 text-terracotta',
}

const AIRPORT_LABELS: Record<string, string> = {
  DMK: 'Don Mueang',
  BKK: 'Suvarnabhumi',
}

export function ScheduledFlightCard({ flight }: ScheduledFlightCardProps) {
  const airportLabel = AIRPORT_LABELS[flight.airportCode] ?? flight.airportCode
  const statusStyle = flight.status ? (STATUS_STYLE[flight.status] ?? STATUS_STYLE['scheduled']) : ''

  const arrivalDate = new Date(flight.scheduledArrival)

  const googleUrl = generateGoogleCalendarUrl({
    title: `Flight ${flight.flightNumber} arrives ${flight.airportCode}`,
    start: arrivalDate,
    end: new Date(arrivalDate.getTime() + 60 * 60 * 1000),  // +1h
    location: `${airportLabel} Airport, Bangkok, Thailand`,
    description: flight.departureCity
      ? `Arrival from ${flight.departureCity}`
      : `Flight ${flight.flightNumber}`,
  })

  const icsUrl = `/api/calendar/flight?flight=${encodeURIComponent(flight.flightNumber)}&airport=${flight.airportCode}&arrival=${encodeURIComponent(new Date(flight.scheduledArrival).toISOString())}&from=${encodeURIComponent(flight.departureCity ?? '')}`

  return (
    <div className="flex items-center gap-4 py-4 border-b border-sand/60 last:border-0">
      {/* Airport badge */}
      <div className="shrink-0 w-14 h-14 rounded-xl bg-sand flex flex-col items-center justify-center">
        <span className="text-xs font-body font-bold text-brown leading-none">
          {flight.airportCode}
        </span>
        <span className="text-[10px] font-body text-charcoal/50 mt-0.5 text-center leading-none px-0.5">
          {airportLabel}
        </span>
      </div>

      {/* Flight info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="font-body font-medium text-brown text-sm">
            {flight.flightNumber}
          </p>
          {flight.airlineName && (
            <span className="text-xs text-charcoal/40 truncate">{flight.airlineName}</span>
          )}
          {flight.status && (
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-body capitalize ${statusStyle}`}>
              {flight.status}
            </span>
          )}
        </div>
        {flight.departureCity && (
          <p className="text-xs text-charcoal/60 truncate">
            from {flight.departureCity}
            {flight.departureIata ? ` (${flight.departureIata})` : ''}
          </p>
        )}
      </div>

      {/* Arrival time */}
      <div className="shrink-0 text-right">
        <p className="text-sm font-body text-charcoal/80">
          {formatArrival(arrivalDate)}
        </p>
        <p className="text-[10px] font-body text-charcoal/40 mt-0.5">ICT</p>
      </div>

      {/* Calendar buttons */}
      <div className="shrink-0 flex flex-col gap-1">
        <a
          href={icsUrl}
          download={`flight-${flight.flightNumber}.ics`}
          aria-label={`Add flight ${flight.flightNumber} to Apple Calendar`}
          className="inline-flex items-center gap-1 text-[10px] font-body text-charcoal/50 hover:text-brown transition-colors px-1.5 py-0.5 rounded border border-sand/80 hover:border-brown/30 hover:bg-sand/30"
        >
          <CalendarDays size={9} aria-hidden="true" />
          Apple
        </a>
        <a
          href={googleUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Add flight ${flight.flightNumber} to Google Calendar`}
          className="inline-flex items-center gap-1 text-[10px] font-body text-charcoal/50 hover:text-brown transition-colors px-1.5 py-0.5 rounded border border-sand/80 hover:border-brown/30 hover:bg-sand/30"
        >
          <CalendarDays size={9} aria-hidden="true" />
          Google
        </a>
      </div>
    </div>
  )
}

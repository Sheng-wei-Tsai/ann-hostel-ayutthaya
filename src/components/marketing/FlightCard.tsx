import { CalendarDays } from 'lucide-react'
import type { CachedFlight } from '@db/schema'
import { generateGoogleCalendarUrl } from '@/lib/calendar'

interface FlightCardProps {
  flight: CachedFlight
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

const AIRPORT_LABELS: Record<string, string> = {
  DMK: 'Don Mueang',
  BKK: 'Suvarnabhumi',
}

export function FlightCard({ flight }: FlightCardProps) {
  const airportLabel = AIRPORT_LABELS[flight.airportCode] ?? flight.airportCode
  const arrivalDate = new Date(flight.scheduledArrival)

  const googleUrl = generateGoogleCalendarUrl({
    title: `Flight ${flight.callsign} arrives ${flight.airportCode}`,
    start: arrivalDate,
    end: new Date(arrivalDate.getTime() + 60 * 60 * 1000),
    location: `${airportLabel} Airport, Bangkok, Thailand`,
    description: flight.departureCity
      ? `Arrival from ${flight.departureCity}`
      : `Flight ${flight.callsign}`,
  })

  const icsUrl = `/api/calendar/flight?flight=${encodeURIComponent(flight.callsign)}&airport=${flight.airportCode}&arrival=${encodeURIComponent(new Date(flight.scheduledArrival).toISOString())}&from=${encodeURIComponent(flight.departureCity ?? '')}`

  return (
    <div className="flex items-center gap-3 py-4 border-b border-sand/60 last:border-0">
      {/* Airport badge */}
      <div className="shrink-0 w-12 h-12 rounded-lg bg-sand/70 flex flex-col items-center justify-center">
        <span className="text-xs font-body font-bold text-brown leading-none">
          {flight.airportCode}
        </span>
        <span className="text-[9px] font-body text-charcoal/45 mt-0.5 text-center leading-tight px-0.5">
          {airportLabel}
        </span>
      </div>

      {/* Flight info */}
      <div className="flex-1 min-w-0">
        <p className="font-body font-semibold text-brown text-sm truncate leading-tight">
          {flight.callsign}
        </p>
        {flight.departureCity && (
          <p className="text-xs text-charcoal/50 truncate mt-0.5">
            from {flight.departureCity}
          </p>
        )}
      </div>

      {/* Arrival time */}
      <div className="shrink-0 text-right mr-1">
        <p className="text-sm font-body text-charcoal/80 leading-tight">
          {formatArrival(arrivalDate)}
        </p>
        <p className="text-[10px] font-body text-charcoal/35 mt-0.5">ICT</p>
      </div>

      {/* Calendar buttons */}
      <div className="shrink-0 flex flex-col gap-1">
        <a
          href={icsUrl}
          download={`flight-${flight.callsign}.ics`}
          aria-label={`Add flight ${flight.callsign} to Apple Calendar`}
          className="inline-flex items-center gap-1 text-[10px] font-body text-charcoal/50 hover:text-brown transition-colors px-1.5 py-0.5 rounded border border-sand/80 hover:border-brown/30 hover:bg-sand/30"
        >
          <CalendarDays size={9} aria-hidden="true" />
          Apple
        </a>
        <a
          href={googleUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Add flight ${flight.callsign} to Google Calendar`}
          className="inline-flex items-center gap-1 text-[10px] font-body text-charcoal/50 hover:text-brown transition-colors px-1.5 py-0.5 rounded border border-sand/80 hover:border-brown/30 hover:bg-sand/30"
        >
          <CalendarDays size={9} aria-hidden="true" />
          Google
        </a>
      </div>
    </div>
  )
}

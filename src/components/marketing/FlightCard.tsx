import type { CachedFlight } from '@db/schema'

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
        <p className="font-body font-medium text-brown text-sm truncate">
          {flight.callsign}
        </p>
        {flight.departureCity && (
          <p className="text-xs text-charcoal/60 truncate">
            from {flight.departureCity}
          </p>
        )}
      </div>

      {/* Arrival time */}
      <div className="shrink-0 text-right">
        <p className="text-sm font-body text-charcoal/80">
          {formatArrival(flight.scheduledArrival)}
        </p>
        <p className="text-[10px] font-body text-charcoal/40 mt-0.5">ICT</p>
      </div>
    </div>
  )
}

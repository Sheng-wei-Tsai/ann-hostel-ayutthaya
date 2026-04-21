// Pure availability logic — no database, no side effects.
// All functions take plain data and return plain data.
// This module has 100% unit test coverage requirement.

export type BedStatus = 'available' | 'booked' | 'maintenance' | 'blackout'

export interface BedInfo {
  id: number
  roomId: number
  label: string
  gender: 'male' | 'female'
  status: 'active' | 'maintenance'
}

export interface OccupiedNight {
  bedId: number
  night: string // YYYY-MM-DD
}

export interface BlackoutPeriod {
  bedId: number
  startsOn: string // YYYY-MM-DD inclusive
  endsOn: string   // YYYY-MM-DD inclusive
}

// Grid: bedId → { night → status }
export type AvailabilityGrid = Record<number, Record<string, BedStatus>>

/**
 * Returns every night in [checkIn, checkOut).
 * A guest checking in on May 1 and out on May 3 occupies nights: May 1, May 2.
 */
export function getNightsInRange(checkIn: string, checkOut: string): string[] {
  const nights: string[] = []
  // Use UTC noon to avoid any DST or local-timezone boundary issues
  const current = new Date(`${checkIn}T12:00:00Z`)
  const end = new Date(`${checkOut}T12:00:00Z`)

  while (current < end) {
    nights.push(current.toISOString().slice(0, 10))
    current.setUTCDate(current.getUTCDate() + 1)
  }

  return nights
}

/**
 * Returns true if the given bed is available for ALL requested nights,
 * considering existing bookings and blackout periods.
 * Maintenance is NOT checked here — filter maintenance beds upstream.
 */
export function isBedAvailable(
  bedId: number,
  nights: string[],
  occupied: OccupiedNight[],
  blackouts: BlackoutPeriod[]
): boolean {
  const occupiedNightsForBed = new Set(
    occupied.filter((o) => o.bedId === bedId).map((o) => o.night)
  )

  for (const night of nights) {
    if (occupiedNightsForBed.has(night)) return false

    for (const bo of blackouts) {
      if (bo.bedId !== bedId) continue
      if (night >= bo.startsOn && night <= bo.endsOn) return false
    }
  }

  return true
}

/**
 * Returns all beds that are available for the full check-in → check-out range.
 * Excludes maintenance beds automatically.
 */
export function getAvailableBedsForRange(
  beds: BedInfo[],
  occupied: OccupiedNight[],
  blackouts: BlackoutPeriod[],
  checkIn: string,
  checkOut: string
): BedInfo[] {
  const nights = getNightsInRange(checkIn, checkOut)

  return beds.filter(
    (bed) =>
      bed.status === 'active' &&
      isBedAvailable(bed.id, nights, occupied, blackouts)
  )
}

/**
 * Count available beds for the range (across all genders).
 */
export function countAvailableBedsForRange(
  beds: BedInfo[],
  occupied: OccupiedNight[],
  blackouts: BlackoutPeriod[],
  checkIn: string,
  checkOut: string
): number {
  return getAvailableBedsForRange(beds, occupied, blackouts, checkIn, checkOut).length
}

/**
 * Build a per-bed, per-night status grid for a date range.
 * Used to render the BedSeatMap and the SSE availability stream.
 */
export function buildAvailabilityGrid(
  beds: BedInfo[],
  occupied: OccupiedNight[],
  blackouts: BlackoutPeriod[],
  checkIn: string,
  checkOut: string
): AvailabilityGrid {
  const nights = getNightsInRange(checkIn, checkOut)
  const grid: AvailabilityGrid = {}

  for (const bed of beds) {
    grid[bed.id] = {}

    for (const night of nights) {
      if (bed.status === 'maintenance') {
        grid[bed.id]![night] = 'maintenance'
        continue
      }

      const isBlackedOut = blackouts.some(
        (bo) => bo.bedId === bed.id && night >= bo.startsOn && night <= bo.endsOn
      )
      if (isBlackedOut) {
        grid[bed.id]![night] = 'blackout'
        continue
      }

      const isOccupied = occupied.some(
        (o) => o.bedId === bed.id && o.night === night
      )
      grid[bed.id]![night] = isOccupied ? 'booked' : 'available'
    }
  }

  return grid
}

/**
 * Summarise availability for SSE broadcast: one entry per bed for a date range.
 * Used as the payload sent to connected clients.
 */
export function summariseBedAvailability(
  beds: BedInfo[],
  occupied: OccupiedNight[],
  blackouts: BlackoutPeriod[],
  checkIn: string,
  checkOut: string
): Array<{ bedId: number; label: string; gender: string; status: BedStatus }> {
  const nights = getNightsInRange(checkIn, checkOut)

  return beds.map((bed) => {
    if (bed.status === 'maintenance') {
      return { bedId: bed.id, label: bed.label, gender: bed.gender, status: 'maintenance' }
    }

    const isBlackedOut = blackouts.some(
      (bo) => bo.bedId === bed.id && nights.some((n) => n >= bo.startsOn && n <= bo.endsOn)
    )
    if (isBlackedOut) {
      return { bedId: bed.id, label: bed.label, gender: bed.gender, status: 'blackout' }
    }

    const isOccupied = occupied.some(
      (o) => o.bedId === bed.id && nights.includes(o.night)
    )
    return {
      bedId: bed.id,
      label: bed.label,
      gender: bed.gender,
      status: isOccupied ? 'booked' : 'available',
    }
  })
}

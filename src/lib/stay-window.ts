import { calculateNights } from './pricing'

const bangkok = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bangkok' })

export function bangkokDate(date = new Date()) {
  return bangkok.format(date)
}

// An available night is not necessarily an available bed for the entire stay.
export function countAvailableBeds(
  rows: { bedId: number; date: string; status: string }[],
  from: string,
  to: string,
) {
  const nights = calculateNights(from, to)
  if (!nights) return 0
  const free = new Map<number, Set<string>>()
  for (const { bedId, date, status } of rows) {
    if (date < from || date >= to || status !== 'available') continue
    const dates = free.get(bedId) ?? new Set<string>()
    dates.add(date)
    free.set(bedId, dates)
  }
  return [...free.values()].filter(dates => dates.size === nights).length
}

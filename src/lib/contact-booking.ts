import { hostel } from '@/lib/hostel'
import { calculateNights } from '@/lib/pricing'
import { bangkokDate } from '@/lib/stay-window'

function isDay(day: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day
}

/** The stay in a /book URL, or null unless it is one the hostel could accept. */
export function stayFromParams(from: string | null, to: string | null, today = bangkokDate()) {
  if (!from || !to || !isDay(from) || !isDay(to) || from < today) return null
  const nights = calculateNights(from, to)
  return nights >= 1 && nights <= 30 ? { from, to } : null
}

export function whatsappBookingUrl(message: string) {
  return `${hostel.whatsapp}?text=${encodeURIComponent(message)}`
}

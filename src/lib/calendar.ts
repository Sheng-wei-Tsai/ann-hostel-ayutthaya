import { hostel } from '@/lib/hostel'
// Pure calendar utilities — no DB, no auth, no Next.js imports.
// Generates iCal (.ics) strings and Google Calendar URLs.

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Format a Date as iCal UTC timestamp: 20260510T070000Z
 */
function toIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    'T' +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    'Z'
  )
}

/**
 * Escape iCal property value special characters: \ ; , \n
 * https://www.rfc-editor.org/rfc/rfc5545#section-3.3.11
 */
function escapeIcsValue(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '')
}

/**
 * Parse a YYYY-MM-DD date string as a UTC Date at the given hour (ICT = UTC+7).
 * e.g. '2026-05-10', 14 (14:00 ICT) → Date at 07:00 UTC
 */
function parseDateAtHourIct(dateStr: string, hour: number): Date {
  const parts = dateStr.split('-').map(Number)
  const year = parts[0] ?? 0
  const month = parts[1] ?? 1
  const day = parts[2] ?? 1
  // ICT is UTC+7, so subtract 7 hours to get UTC
  return new Date(Date.UTC(year, month - 1, day, hour - 7, 0, 0))
}

/** Generate a random UUID-like UID for iCal events */
function generateUid(): string {
  const rand = () => Math.random().toString(36).slice(2, 10)
  return `${rand()}${rand()}@unit2.hostel`
}

// ─── Booking .ics ─────────────────────────────────────────────────────────────

interface BookingIcsParams {
  checkIn: string   // YYYY-MM-DD
  checkOut: string  // YYYY-MM-DD
  code: string
  guestName: string
  locale: string
}

const bookingSummaryByLocale: Record<string, string> = {
  en: `${hostel.name} — Check-in`,
  th: `${hostel.name} — เช็คอิน`,
  zh: `${hostel.name} — 入住`,
}

export function generateBookingIcs(params: BookingIcsParams): string {
  const { checkIn, checkOut, code, locale } = params
  const dtStart = toIcsUtc(parseDateAtHourIct(checkIn, parseInt(hostel.checkIn, 10)))   // 14:00 ICT check-in
  const dtEnd = toIcsUtc(parseDateAtHourIct(checkOut, parseInt(hostel.checkOut, 10)))    // 12:00 ICT checkout
  const now = toIcsUtc(new Date())
  const uid = generateUid()
  const summary = escapeIcsValue(
    `${bookingSummaryByLocale[locale] ?? bookingSummaryByLocale.en} — ${code}`
  )
  const location = escapeIcsValue(hostel.address(locale))
  const description = escapeIcsValue(
    `Confirmation code: ${code}\\nContact: ${hostel.whatsapp}\\nAddress: ${hostel.address(locale)}`
  )

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UNIT 2 Hostel//Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\n')
}

// ─── Flight .ics ──────────────────────────────────────────────────────────────

interface FlightIcsParams {
  flightNumber: string
  departureCity: string
  arrivalAirport: string       // 'BKK' | 'DMK'
  scheduledArrival: Date
}

const airportNames: Record<string, string> = {
  BKK: 'Suvarnabhumi (BKK)',
  DMK: 'Don Mueang (DMK)',
}

export function generateFlightIcs(params: FlightIcsParams): string {
  const { flightNumber, departureCity, arrivalAirport, scheduledArrival } = params
  const dtStart = toIcsUtc(scheduledArrival)
  // Default event duration: 1 hour after arrival (landing + deplaning)
  const dtEnd = toIcsUtc(new Date(scheduledArrival.getTime() + 60 * 60 * 1000))
  const now = toIcsUtc(new Date())
  const uid = generateUid()
  const airportLabel = airportNames[arrivalAirport] ?? arrivalAirport
  const summary = escapeIcsValue(`Flight ${flightNumber} arrives ${airportLabel}`)
  const location = escapeIcsValue(airportLabel)
  const description = escapeIcsValue(
    `Flight: ${flightNumber}\\nFrom: ${departureCity}\\nArriving: ${airportLabel}`
  )

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//UNIT 2 Hostel//Flight//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\n')
}

// ─── Google Calendar URL ──────────────────────────────────────────────────────

interface GoogleCalendarParams {
  title: string
  start: Date
  end: Date
  location: string
  description: string
}

export function generateGoogleCalendarUrl(params: GoogleCalendarParams): string {
  const { title, start, end, location, description } = params
  const dates = `${toIcsUtc(start)}/${toIcsUtc(end)}`
  const url = new URL('https://calendar.google.com/calendar/render')
  url.searchParams.set('action', 'TEMPLATE')
  url.searchParams.set('text', title)
  url.searchParams.set('dates', dates)
  url.searchParams.set('location', location)
  url.searchParams.set('details', description)
  return url.toString()
}

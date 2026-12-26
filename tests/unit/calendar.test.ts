import { describe, it, expect } from 'vitest'
import {
  generateBookingIcs,
  generateFlightIcs,
  generateGoogleCalendarUrl,
} from '@/lib/calendar'

// ─── generateBookingIcs ───────────────────────────────────────────────────────

describe('generateBookingIcs', () => {
  const base = {
    checkIn: '2026-05-10',
    checkOut: '2026-05-13',
    code: 'UNIT2ABC',
    guestName: 'Alice Traveller',
    locale: 'en',
  }

  it('returns a string starting with VCALENDAR', () => {
    const ics = generateBookingIcs(base)
    expect(ics.trimStart()).toMatch(/^BEGIN:VCALENDAR/)
  })

  it('ends with END:VCALENDAR', () => {
    const ics = generateBookingIcs(base)
    expect(ics.trimEnd()).toMatch(/END:VCALENDAR$/)
  })

  it('contains a VEVENT block', () => {
    const ics = generateBookingIcs(base)
    expect(ics).toContain('BEGIN:VEVENT')
    expect(ics).toContain('END:VEVENT')
  })

  it('sets DTSTART to check-in date at 14:00 Asia/Bangkok', () => {
    const ics = generateBookingIcs(base)
    // 14:00 ICT (UTC+7) = 07:00 UTC → 20260510T070000Z
    expect(ics).toContain('DTSTART:20260510T070000Z')
  })

  it('sets DTEND to check-out date at 12:00 Asia/Bangkok', () => {
    const ics = generateBookingIcs(base)
    // 12:00 ICT (UTC+7) = 05:00 UTC → 20260513T050000Z
    expect(ics).toContain('DTEND:20260513T050000Z')
  })

  it('includes the hostel address as LOCATION', () => {
    const ics = generateBookingIcs(base)
    expect(ics).toContain('LOCATION:77 5\\, Ho Rattanachai\\, Phra Nakhon Si Ayutthaya District\\, Phra Nakhon Si Ayutthaya 13000\\, Thailand')
  })

  it('includes the confirmation code in SUMMARY', () => {
    const ics = generateBookingIcs(base)
    expect(ics).toContain('UNIT2ABC')
  })

  it('includes the WhatsApp contact in DESCRIPTION', () => {
    const ics = generateBookingIcs(base)
    expect(ics).toContain('wa.me/66990022486')
  })

  it('escapes commas in SUMMARY and DESCRIPTION', () => {
    const ics = generateBookingIcs({ ...base, guestName: 'Doe, Jane' })
    // Should not have unescaped bare commas in property values
    // (commas in iCal property values must be escaped as \,)
    const lines = ics.split('\n')
    const summaryLine = lines.find((l) => l.startsWith('SUMMARY:'))
    expect(summaryLine).toBeDefined()
    if (summaryLine) {
      // Any commas in the value must be escaped
      const value = summaryLine.replace('SUMMARY:', '')
      const unescapedComma = /(?<!\\),/.test(value)
      expect(unescapedComma).toBe(false)
    }
  })

  it('generates a unique UID per call', () => {
    const ics1 = generateBookingIcs(base)
    const ics2 = generateBookingIcs(base)
    const uid1 = ics1.match(/UID:(.+)/)?.[1]?.trim()
    const uid2 = ics2.match(/UID:(.+)/)?.[1]?.trim()
    expect(uid1).toBeDefined()
    expect(uid2).toBeDefined()
    expect(uid1).not.toBe(uid2)
  })
})

// ─── generateFlightIcs ────────────────────────────────────────────────────────

describe('generateFlightIcs', () => {
  const base = {
    flightNumber: 'TG401',
    departureCity: 'Tokyo',
    arrivalAirport: 'BKK',
    scheduledArrival: new Date('2026-05-10T08:30:00Z'),
  }

  it('returns a valid VCALENDAR string', () => {
    const ics = generateFlightIcs(base)
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('BEGIN:VEVENT')
    expect(ics).toContain('END:VEVENT')
    expect(ics).toContain('END:VCALENDAR')
  })

  it('includes the flight number in SUMMARY', () => {
    const ics = generateFlightIcs(base)
    expect(ics).toContain('TG401')
  })

  it('includes the arrival airport in SUMMARY or LOCATION', () => {
    const ics = generateFlightIcs(base)
    expect(ics).toContain('BKK')
  })

  it('sets DTSTART to scheduled arrival time in UTC', () => {
    const ics = generateFlightIcs(base)
    // 2026-05-10T08:30:00Z → 20260510T083000Z
    expect(ics).toContain('DTSTART:20260510T083000Z')
  })

  it('includes departure city in DESCRIPTION', () => {
    const ics = generateFlightIcs(base)
    expect(ics).toContain('Tokyo')
  })
})

// ─── generateGoogleCalendarUrl ────────────────────────────────────────────────

describe('generateGoogleCalendarUrl', () => {
  const base = {
    title: 'UNIT 2 Hostel Check-in',
    start: new Date('2026-05-10T07:00:00Z'), // 14:00 ICT
    end: new Date('2026-05-13T05:00:00Z'),   // 12:00 ICT
    location: '77/5 Ho Rattanachai, Ayutthaya 13000, Thailand',
    description: 'Confirmation: UNIT2ABC',
  }

  it('returns a URL starting with https://calendar.google.com', () => {
    const url = generateGoogleCalendarUrl(base)
    expect(url).toMatch(/^https:\/\/calendar\.google\.com\/calendar\/render/)
  })

  it('includes action=TEMPLATE', () => {
    const url = generateGoogleCalendarUrl(base)
    expect(url).toContain('action=TEMPLATE')
  })

  it('encodes the title in the text param', () => {
    const url = generateGoogleCalendarUrl(base)
    const parsed = new URL(url)
    expect(parsed.searchParams.get('text')).toBe('UNIT 2 Hostel Check-in')
  })

  it('formats dates as YYYYMMDDTHHmmSSZ in the dates param', () => {
    const url = generateGoogleCalendarUrl(base)
    const parsed = new URL(url)
    const dates = parsed.searchParams.get('dates')
    expect(dates).toBe('20260510T070000Z/20260513T050000Z')
  })

  it('includes location param', () => {
    const url = generateGoogleCalendarUrl(base)
    const parsed = new URL(url)
    expect(parsed.searchParams.get('location')).toBe(base.location)
  })

  it('includes details param', () => {
    const url = generateGoogleCalendarUrl(base)
    const parsed = new URL(url)
    expect(parsed.searchParams.get('details')).toBe('Confirmation: UNIT2ABC')
  })

  it('handles special characters in title safely', () => {
    const url = generateGoogleCalendarUrl({ ...base, title: 'Loi Krathong & Water Festival' })
    const parsed = new URL(url)
    expect(parsed.searchParams.get('text')).toBe('Loi Krathong & Water Festival')
  })
})

import { expect, it } from 'vitest'
import { createTranslator } from 'next-intl'
import { generateBookingIcs } from '@/lib/calendar'
import { hostel, hostelValues } from '@/lib/hostel'

it('uses the verified Google Maps place, not the search viewport', () => {
  expect(hostel.name).toBe('Unit2 Hostel Ayutthaya')
  expect(hostel.latitude).toBe(14.3570115)
  expect(hostel.longitude).toBe(100.5777252)
  expect(new URL(hostel.maps).searchParams.get('query_place_id')).toBe('ChIJb9uBSRyJHTERoFlaPhipQ90')
  expect(hostel.tel).toBe('tel:+66990022486')
  expect(hostel.phone).toBe('+66 99 002 2486')
})

it.each(['en', 'th', 'zh'])('renders the verified contacts and stay times in %s', async locale => {
  const messages = (await import('../../messages/' + locale + '.json')).default
  const t = createTranslator({ locale, messages })
  const values = hostelValues(locale)
  const address = locale === 'th' ? '77 5 ตำบลหอรัตนไชย' : '77 5, Ho Rattanachai'
  for (const key of ['home.location.address', 'contact.address', 'about.contact.addressFull', 'footer.address', 'selfCheckin.step1.body']) {
    expect(t(key, values)).toContain(address)
  }
  expect(t('coworking.ctaPhone', values)).toBe('+66 99 002 2486')
  expect(t('faq.items.checkin.a', values)).toMatch(/14:00.*12:00/)
  expect(generateBookingIcs({checkIn:'2027-01-02',checkOut:'2027-01-03',code:'UNIT2ABC',locale,guestName:'Test'}))
    .toContain('LOCATION:' + address.replace(',', '\\,'))
})

it('shows the listed checkout in the terms and uses the verified map pin', async () => {
  const { readFileSync } = await import('node:fs')
  expect(readFileSync('src/app/[locale]/terms/page.tsx', 'utf8')).toContain('Check-out: by {hostel.checkOut}')
  expect(readFileSync('src/components/marketing/GoogleMapEmbed.tsx','utf8')).toContain('hostel.latitude')
})

it('uses the listed free amenities in the seed and shared stay times in booking emails', async () => {
  const { readFileSync } = await import('node:fs')
  const seed = readFileSync('db/seed.ts', 'utf8')
  for (const lang of ['en', 'th', 'zh']) {
    expect(seed).toContain(lang + '.home.amenities.wifi')
    expect(seed).toContain(lang + '.home.amenities.parking')
  }
  for (const template of ['BookingRequestReceived', 'ReservationConfirmed']) {
    const content = readFileSync('src/emails/' + template + '.tsx', 'utf8')
    expect(content).toContain('{hostel.checkIn}')
    expect(content).toContain('{hostel.checkOut}')
  }
})

it('passes the hostel name to the translated home link in every navigation region', async () => {
  const { readFileSync } = await import('node:fs')
  for (const region of ['SiteNav', 'NavMobile', 'SiteFooter']) {
    const source = readFileSync('src/components/layout/' + region + '.tsx', 'utf8')
    expect(source).toContain("('homeLabel', { hostelName: hostel.name })")
  }
})

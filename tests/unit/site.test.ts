import { expect, it } from 'vitest'
import { siteUrl, senderEmail } from '@/lib/site-url'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { ReservationConfirmed } from '@/emails/ReservationConfirmed'

it.each(['http://localhost:3001','https://LOCALHOST.', 'https://127.1', 'https://[::1]', 'https://demo.localhost', '', 'invalid', 'https://unit2' + '.co'])('rejects unsafe production origin %s', value => {
  expect(siteUrl(value, true)).toBe('https://annhostelinayutthaya.vercel.app')
})
it('normalizes a hosted URL and keeps local development working', () => {
  expect(siteUrl('https://hotel.example/path/', true)).toBe('https://hotel.example')
  expect(siteUrl('http://localhost:3000/', false)).toBe('http://localhost:3000')
})
it('requires an explicit production sender', () => {
  expect(() => senderEmail('', true)).toThrow('RESEND_FROM')
  expect(senderEmail('hotel@example.org', true)).toBe('hotel@example.org')
})
it.each(['en','th','zh'])('links the actual confirmation page in %s', locale => {
  const html = renderToStaticMarkup(createElement(ReservationConfirmed, {
    locale, guestName: 'Guest', reservationCode: 'ABC123', checkIn: '2027-02-01',
    checkOut: '2027-02-08', totalThb: 2100,
  }))
  expect(html).toContain('href="' + siteUrl() + '/' + locale + '/confirmation/ABC123"')
  expect(html).toContain('300')
})

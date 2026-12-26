import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

it.each(['en','th','zh'])('uses stable, translated weekdays for %s during hydration', locale => {
  const messages = JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'))
  expect(messages.book.dates.weekdays.split(' ')).toHaveLength(7)
})
it('starts today at Bangkok midnight, including over New Year', async () => {
  const { bangkokDate } = await import('@/lib/stay-window')
  expect(bangkokDate(new Date('2026-12-31T16:59:59Z'))).toBe('2026-12-31')
  expect(bangkokDate(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01-01')
})
it('counts only beds available every selected night, including incomplete snapshots', async () => {
  const { countAvailableBeds } = await import('@/lib/stay-window')
  const start = '2027-01-01'
  const rows = [1,2,3].map(bedId => ({ bedId, date: start, status: 'available' }))
  rows.push({bedId:1,date:'2027-01-02',status:'booked'}, {bedId:2,date:'2027-01-02',status:'available'})
  expect(countAvailableBeds(rows, start, '2027-01-03')).toBe(1)
  expect(countAvailableBeds(rows, start, '2027-01-02')).toBe(3)
})

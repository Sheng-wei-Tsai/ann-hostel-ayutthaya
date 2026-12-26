import { expect, it } from 'vitest'
import { parseMonth, rangeForMonth } from '@/lib/month-range'

it.each([
  [2026,12,'2027-01-01','2027-01-31'],
  [2027,-1,'2026-12-01','2026-12-31'],
  [2028,1,'2028-02-01','2028-02-29'],
] as const)('normalizes the calendar window for %i month %i', (year, month, start, end) => {
  expect(rangeForMonth(year, month)).toEqual({ start, end })
})

it.each([
  ['2031-05', { year: 2031, month: 4 }],
  ['2031-00', { year: 2026, month: 11 }],
  ['1999-05', { year: 2026, month: 11 }],
  [['2031-05', '2031-06'], { year: 2026, month: 11 }],
  [undefined, { year: 2026, month: 11 }],
])('reads the month parameter %j', (value, expected) => {
  expect(parseMonth(value, '2026-12-26')).toEqual(expected)
})

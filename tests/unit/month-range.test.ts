import { expect, it } from 'vitest'
import { rangeForMonth } from '@/lib/month-range'

it.each([
  [2026,12,'2027-01-01','2027-01-31'],
  [2027,-1,'2026-12-01','2026-12-31'],
  [2028,1,'2028-02-01','2028-02-29'],
] as const)('normalizes the calendar window for %i month %i', (year, month, start, end) => {
  expect(rangeForMonth(year, month)).toEqual({ start, end })
})

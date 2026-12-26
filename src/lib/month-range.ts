// Months are zero-based and may be out of range: 12 is next January.
export function rangeForMonth(year: number, month: number) {
  const iso = (date: Date) => date.toISOString().slice(0, 10)
  return {
    start: iso(new Date(Date.UTC(year, month, 1))),
    end: iso(new Date(Date.UTC(year, month + 1, 0))),
  }
}

/** Reads `?month=YYYY-MM`. Anything invalid falls back to the month containing `today` (YYYY-MM-DD). */
export function parseMonth(value: unknown, today: string) {
  const month = typeof value === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) ? value : today
  return { year: Number(month.slice(0, 4)), month: Number(month.slice(5, 7)) - 1 }
}

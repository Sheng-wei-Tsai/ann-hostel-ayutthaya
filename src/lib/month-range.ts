// The admin calendar loads the current, previous and next zero-based months.
export function rangeForMonth(year: number, month: number) {
  const iso = (date: Date) => date.toISOString().slice(0, 10)
  return {
    start: iso(new Date(Date.UTC(year, month, 1))),
    end: iso(new Date(Date.UTC(year, month + 1, 0))),
  }
}

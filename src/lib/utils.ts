import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge Tailwind classes safely. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Format a date string (YYYY-MM-DD) for display. */
export function formatDate(
  dateStr: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }
): string {
  return new Intl.DateTimeFormat(localeToIntl(locale), options).format(
    new Date(`${dateStr}T00:00:00`)
  )
}

/** Format currency in THB with optional USD/CNY hint. */
export function formatThb(amount: number): string {
  return `${amount.toLocaleString('en')} THB`
}

/** Generate a random alphanumeric confirmation code. */
export function generateConfirmationCode(length = 8): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // no ambiguous chars
  return Array.from({ length }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

/** Map our locale codes to Intl locale strings. */
function localeToIntl(locale: string): string {
  const map: Record<string, string> = { en: 'en-US', th: 'th-TH', zh: 'zh-CN' }
  return map[locale] ?? locale
}

/** Convert a Thai Buddhist Era year to Gregorian (subtract 543). */
export function buddhistYearToGregorian(buddhistYear: number): number {
  return buddhistYear - 543
}

/** Format a date with Thai Buddhist calendar annotation for TH locale. */
export function formatDateWithBuddhistEra(dateStr: string): { gregorian: string; buddhist: string } {
  const date = new Date(`${dateStr}T00:00:00`)
  const gregorian = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)

  const buddhistYear = date.getFullYear() + 543
  const buddhist = new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
  }).format(date) + ` พ.ศ. ${buddhistYear}`

  return { gregorian, buddhist }
}

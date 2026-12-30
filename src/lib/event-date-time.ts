import { z } from 'zod'

// The admin actions also accept minute precision and compact offsets like +0700.
// Expand those forms before validation without guessing a missing time zone.
export const eventDateTime = z.string()
  .transform(value => value
    .replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
    .replace(/(T\d{2}:\d{2})(?=Z$|[+-]\d{2}:\d{2}$)/, '$1:00'))
  .pipe(z.iso.datetime({ offset: true }))

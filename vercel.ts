// Typed Vercel project configuration.
// Replaces vercel.json — processed by `npx @vercel/config compile`.
// See: https://vercel.com/docs/project-configuration/vercel-ts

import { routes, type VercelConfig } from '@vercel/config/v1'

export const config: VercelConfig = {
  framework: 'nextjs',

  crons: [
    {
      // Hobby plan: once daily at 03:00 UTC (10:00 Bangkok).
      // Upgrade to Pro for 5-minute frequency (faster bed release).
      path: '/api/cron/housekeeping',
      schedule: '0 3 * * *',
    },
    {
      // Refresh events + flights once daily at 04:00 UTC.
      path: '/api/cron/events-flights',
      schedule: '0 4 * * *',
    },
    {
      // Refresh Google Places data (hostel details, reviews, photos, distances) at 05:00 UTC.
      path: '/api/cron/places',
      schedule: '0 5 * * *',
    },
  ],

  headers: [
    // Prevent search engines from indexing admin routes.
    routes.header('/admin/(.*)', [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
  ],
}

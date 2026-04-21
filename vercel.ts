// Typed Vercel project configuration.
// Replaces vercel.json — processed by `npx @vercel/config compile`.
// See: https://vercel.com/docs/project-configuration/vercel-ts

import { routes, type VercelConfig } from '@vercel/config/v1'

export const config: VercelConfig = {
  framework: 'nextjs',

  crons: [
    {
      // Release pending reservation holds older than 10 minutes.
      // Runs every 5 minutes — short enough that beds are rarely blocked > 15 min.
      path: '/api/cron/housekeeping',
      schedule: '*/5 * * * *',
    },
    {
      // Refresh Ticketmaster events (upsert) and OpenSky flight arrivals (replace).
      // Every 6 hours — well within Ticketmaster's 5K/day free tier.
      path: '/api/cron/events-flights',
      schedule: '0 */6 * * *',
    },
  ],

  headers: [
    // Prevent search engines from indexing admin routes.
    routes.header('/admin/(.*)', [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
  ],
}

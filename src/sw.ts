import { defaultCache } from '@serwist/next/worker'
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist'
import { Serwist, CacheFirst, NetworkFirst, NetworkOnly, StaleWhileRevalidate, ExpirationPlugin, CacheableResponsePlugin } from 'serwist'

declare global {
  interface ServiceWorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}

declare const self: ServiceWorkerGlobalScope

const ONE_YEAR = 60 * 60 * 24 * 365
const ONE_DAY = 60 * 60 * 24
const SEVEN_DAYS = 60 * 60 * 24 * 7

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      matcher: ({ url }) => /^\/(?:en|th|zh)\/(?:guest|confirmation)(?:\/|$)|^\/api\/(?:auth|calendar)\//.test(url.pathname),
      handler: new NetworkOnly(),
    },
    // ── Never cache: SSE stream ──────────────────────────────────────────────
    {
      matcher: /\/api\/availability\/stream/,
      handler: new NetworkOnly(),
    },
    // ── Never cache: admin panel + admin API ─────────────────────────────────
    {
      matcher: /^\/(en|th|zh)\/admin|\/admin|\/api\/admin/,
      handler: new NetworkOnly(),
    },
    // ── Never cache: cron + mutation endpoints ───────────────────────────────
    {
      matcher: /\/api\/cron|\/api\/owner-approval/,
      handler: new NetworkOnly(),
    },
    // ── Static brand assets (photos, icons, brand) — 1 year ──────────────────
    {
      matcher: /\/(photos|brand|assets|icons)\/.+/,
      handler: new CacheFirst({
        cacheName: 'static-assets-v1',
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxAgeSeconds: ONE_YEAR, maxEntries: 200 }),
        ],
      }),
    },
    // ── Google Fonts ─────────────────────────────────────────────────────────
    {
      matcher: /^https:\/\/fonts\.(googleapis|gstatic)\.com/,
      handler: new CacheFirst({
        cacheName: 'google-fonts-v1',
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxAgeSeconds: ONE_YEAR, maxEntries: 30 }),
        ],
      }),
    },
    // ── Availability snapshot (JSON, not SSE) — 24h ──────────────────────────
    {
      matcher: /\/api\/availability(?!\/stream)/,
      handler: new NetworkFirst({
        cacheName: 'availability-v1',
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxAgeSeconds: ONE_DAY }),
        ],
      }),
    },
    // ── External event images (serpapi/google, ticketmaster, eventpop, etc.) — SWR 24h ───────
    {
      matcher: /^https:\/\/.+\.(serpapi\.com|googleusercontent\.com|gstatic\.com|ticketmaster\.com|ticketm\.net|eventpop\.me|predicthq\.com|bandsintown\.com|wikimedia\.org)/,
      handler: new StaleWhileRevalidate({
        cacheName: 'event-images-v1',
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxAgeSeconds: ONE_DAY, maxEntries: 100 }),
        ],
      }),
    },
    // ── Locale page routes — NetworkFirst with 7-day offline shell ───────────
    {
      matcher: /^\/(en|th|zh)\//,
      handler: new NetworkFirst({
        cacheName: 'pages-v1',
        networkTimeoutSeconds: 5,
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({ maxAgeSeconds: SEVEN_DAYS, maxEntries: 60 }),
        ],
        fetchOptions: {
          redirect: 'follow',
        },
      }),
    },
    // ── Next.js static chunks and other assets ───────────────────────────────
    ...defaultCache,
  ],
  fallbacks: {
    entries: [
      {
        url: '/offline',
        matcher({ request }) {
          return request.destination === 'document'
        },
      },
    ],
  },
})

serwist.addEventListeners()

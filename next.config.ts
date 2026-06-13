import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import withSerwistInit from '@serwist/next'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const withSerwist = withSerwistInit({
  swSrc: 'src/sw.ts',
  swDest: 'public/sw.js',
  disable: process.env.NODE_ENV === 'development',
  reloadOnOnline: true,
})

// Fallback CSP for API routes and non-page routes (no inline scripts there).
// Page routes get a nonce-based CSP from middleware instead.
const ContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' https://www.googletagmanager.com https://www.google-analytics.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // Images from all remotePatterns sources + data URIs + blobs (lightbox)
  "img-src 'self' data: blob: https:",
  // API calls: GA, Anthropic (admin chat), Neon/Resend go server-side
  "connect-src 'self' https://www.google-analytics.com https://analytics.google.com https://api.anthropic.com",
  // Three.js workers use blob: workers
  "worker-src 'self' blob:",
  // Map embeds — Google Maps when key configured, OSM as fallback
  "frame-src https://www.openstreetmap.org https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  // Production only: Safari/WebKit honors upgrade-insecure-requests and HSTS
  // on http://localhost (unlike Chromium) and upgrades every asset to https,
  // which the dev server cannot serve — the site loads unstyled in Safari.
  ...(process.env.NODE_ENV === 'development' ? [] : ['upgrade-insecure-requests']),
].join('; ')

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  ...(process.env.NODE_ENV === 'development'
    ? []
    : [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]),
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Content-Security-Policy', value: ContentSecurityPolicy },
]

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.public.blob.vercel-storage.com',
      },
      // Ticketmaster event images (Discovery API)
      {
        protocol: 'https',
        hostname: '**.ticketmaster.com',
      },
      {
        protocol: 'https',
        hostname: '**.ticketm.net',
      },
      {
        protocol: 'https',
        hostname: 's1.ticketm.net',
      },
      // Eventpop event images (Thai event platform)
      {
        protocol: 'https',
        hostname: '**.eventpop.me',
      },
      // Wikimedia Commons (image fallback for events without photos)
      {
        protocol: 'https',
        hostname: 'upload.wikimedia.org',
      },
      // TAT Data API official media CDN (events + attractions)
      {
        protocol: 'https',
        hostname: '**.tatdataapi.io',
      },
      // PredictHQ event images
      {
        protocol: 'https',
        hostname: '**.predicthq.com',
      },
      // Google Events (via SerpApi) event images + Google-hosted thumbnails
      {
        protocol: 'https',
        hostname: 'serpapi.com',
      },
      {
        protocol: 'https',
        hostname: '**.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: '**.gstatic.com',
      },
      // Bandsintown artist / concert photos
      {
        protocol: 'https',
        hostname: 'photos.bandsintown.com',
      },
      {
        protocol: 'https',
        hostname: 's3.amazonaws.com',
        pathname: '/bit-photos/**',
      },
    ],
    localPatterns: [
      {
        pathname: '/photos/**',
      },
      {
        pathname: '/brand/**',
      },
    ],
  },
}

export default withSerwist(withNextIntl(nextConfig))

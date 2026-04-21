import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

const nextConfig: NextConfig = {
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

export default withNextIntl(nextConfig)

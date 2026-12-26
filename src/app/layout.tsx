import { hostel } from '@/lib/hostel'
import { siteUrl } from '@/lib/site-url'
import type { Metadata, Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: '#7B5E1A',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export const metadata: Metadata = {
  title: {
    template: `%s | ${hostel.name}`,
    default: 'UNIT 2 — Co-working Space & Hostel, Ayutthaya',
  },
  description:
    "Ayutthaya's only co-working hostel. Clean 4-bed dorms (male & female-only), self check-in, steps from UNESCO World Heritage temples. 350 THB / night.",
  keywords: [
    'hostel Ayutthaya',
    'co-working Ayutthaya',
    'co-working space Ayutthaya',
    'female-only dorm Thailand',
    'budget accommodation Ayutthaya',
    'backpacker Thailand',
    'UNESCO World Heritage Thailand',
    'workation Ayutthaya',
    'digital nomad Ayutthaya',
    'Thai backpacker hostel',
    'ที่พัก อยุธยา',
    'โฮสเทล อยุธยา',
    '泰国大城民宿',
    '大城联合办公',
  ],
  metadataBase: new URL(siteUrl()),
  openGraph: {
    type: 'website',
    siteName: 'UNIT 2 Hostel',
    images: [
      {
        url: '/photos/outlook/exterior-1.webp',
        width: 1200,
        height: 630,
        alt: 'UNIT 2 Co-working Space & Hostel — Ayutthaya, Thailand',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/photos/outlook/exterior-1.webp'],
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'UNIT 2 Hostel',
  },
  icons: {
    shortcut: '/icons/icon-32x32.png',
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    icon: [
      { url: '/icons/icon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/icons/icon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
}

// Root layout — no locale provider here; that lives in [locale]/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}

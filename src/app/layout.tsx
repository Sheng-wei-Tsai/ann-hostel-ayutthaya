import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: {
    template: '%s | UNIT 2 Hostel Ayutthaya',
    default: 'UNIT 2 — Co-working Space & Hostel, Ayutthaya',
  },
  description:
    'Clean, minimal hostel beds and a co-working space in the heart of Ayutthaya. 350 THB / person / night. Book online with self check-in.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_URL ?? 'http://localhost:3000'),
  openGraph: {
    type: 'website',
    siteName: 'UNIT 2 Hostel',
  },
}

// Root layout — no locale provider here; that lives in [locale]/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children
}

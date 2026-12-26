import { hostel } from '@/lib/hostel'
import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: hostel.name,
    short_name: 'UNIT 2',
    description: 'Hostel beds & co-working space in Ayutthaya. 350 THB/night.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FDF8EF',
    theme_color: '#7B5E1A',
    orientation: 'portrait-primary',
    categories: ['travel', 'lifestyle'],
    icons: [
      { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icon-512x512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    screenshots: [
      {
        src: '/photos/outlook/exterior-1.webp',
        sizes: '1200x630',
        type: 'image/webp',
        label: 'UNIT 2 Hostel exterior',
      },
    ],
  }
}

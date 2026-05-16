import type { MetadataRoute } from 'next'

const BASE_URL = (process.env.NEXT_PUBLIC_URL ?? 'https://unit2.co').replace(/\/$/, '')
const LOCALES = ['en', 'th', 'zh'] as const

const ROUTES = [
  { path: '',                   priority: 1.0, changeFrequency: 'monthly' as const },
  { path: '/rooms/male-dorm',   priority: 0.9, changeFrequency: 'monthly' as const },
  { path: '/rooms/female-dorm', priority: 0.9, changeFrequency: 'monthly' as const },
  { path: '/book',              priority: 0.9, changeFrequency: 'monthly' as const },
  { path: '/tours',             priority: 0.8, changeFrequency: 'weekly'  as const },
  { path: '/events',            priority: 0.8, changeFrequency: 'daily'   as const },
  { path: '/plan-around',       priority: 0.7, changeFrequency: 'weekly'  as const },
  { path: '/coworking',         priority: 0.7, changeFrequency: 'monthly' as const },
  { path: '/location',          priority: 0.7, changeFrequency: 'yearly'  as const },
  { path: '/about',             priority: 0.6, changeFrequency: 'yearly'  as const },
  { path: '/contact',           priority: 0.6, changeFrequency: 'yearly'  as const },
  { path: '/faq',               priority: 0.5, changeFrequency: 'monthly' as const },
  { path: '/self-checkin',      priority: 0.4, changeFrequency: 'monthly' as const },
  { path: '/terms',             priority: 0.2, changeFrequency: 'yearly'  as const },
  { path: '/privacy',           priority: 0.2, changeFrequency: 'yearly'  as const },
  { path: '/refund',            priority: 0.2, changeFrequency: 'yearly'  as const },
  { path: '/cookies',           priority: 0.2, changeFrequency: 'yearly'  as const },
]

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.flatMap(({ path, priority, changeFrequency }) =>
    LOCALES.map((locale) => ({
      url: `${BASE_URL}/${locale}${path}`,
      priority,
      changeFrequency,
      alternates: {
        languages: Object.fromEntries(
          LOCALES.map((l) => [l, `${BASE_URL}/${l}${path}`]),
        ),
      },
    })),
  )
}

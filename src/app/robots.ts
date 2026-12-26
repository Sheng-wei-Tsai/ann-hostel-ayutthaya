import { siteUrl } from '@/lib/site-url'
import type { MetadataRoute } from 'next'

const BASE_URL = siteUrl()

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/',
          '/api/',
          '/guest/',
          '/en/guest/',
          '/th/guest/',
          '/zh/guest/',
          '/confirmation/',
          '/en/confirmation/',
          '/th/confirmation/',
          '/zh/confirmation/',
          '/offline',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}

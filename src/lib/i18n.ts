import { defineRouting } from 'next-intl/routing'
import { createNavigation } from 'next-intl/navigation'

export const routing = defineRouting({
  locales: ['en', 'th', 'zh'] as const,
  defaultLocale: 'en',
  // Locale prefix on every path: /en/... /th/... /zh/...
  localePrefix: 'always',
})

// Typed navigation helpers — use these instead of next/link / next/navigation
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing)

export type Locale = (typeof routing.locales)[number]

export function isValidLocale(locale: string): locale is Locale {
  return (routing.locales as readonly string[]).includes(locale)
}

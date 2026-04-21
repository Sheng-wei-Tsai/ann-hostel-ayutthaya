import { getRequestConfig } from 'next-intl/server'
import { routing } from '@/lib/i18n'

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale

  // Fall back to default locale if the incoming locale is unknown
  if (!locale || !(routing.locales as readonly string[]).includes(locale)) {
    locale = routing.defaultLocale
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  }
})

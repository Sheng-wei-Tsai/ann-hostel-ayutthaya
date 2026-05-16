import Link from 'next/link'
import { getTranslations, getLocale } from 'next-intl/server'

export default async function NotFound() {
  const locale = await getLocale()
  const t = await getTranslations('errors.notFound')
  return (
    <main className="min-h-[100dvh] bg-cream flex flex-col items-center justify-center px-5 text-center">
      <h1 className="font-display text-6xl text-brown mb-4">404</h1>
      <p className="font-body text-charcoal/60 mb-8">{t('body')}</p>
      <Link
        href={`/${locale}`}
        className="btn-primary inline-flex items-center rounded-full px-6 py-3 text-sm font-body font-medium"
      >
        {t('home')}
      </Link>
    </main>
  )
}

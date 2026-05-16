import { getTranslations } from 'next-intl/server'

export async function SkipToContent({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'nav' })
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:rounded-lg focus:bg-brown focus:px-4 focus:py-2.5 focus:text-sm focus:font-body focus:font-semibold focus:text-cream focus:shadow-float"
    >
      {t('skipToContent')}
    </a>
  )
}

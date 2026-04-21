import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { LoginForm } from './LoginForm'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'guest.login' })
  return { title: t('title') }
}

export default async function GuestLoginPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'guest.login' })

  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center">
          <h1 className="font-display text-3xl text-brown mb-2">{t('title')}</h1>
          <p className="font-body text-sm text-charcoal/60">{t('subtitle')}</p>
        </div>

        <KranokDivider />

        <div className="bg-white rounded-2xl border border-sand shadow-card p-6">
          <LoginForm locale={locale} />
        </div>
      </div>
    </main>
  )
}

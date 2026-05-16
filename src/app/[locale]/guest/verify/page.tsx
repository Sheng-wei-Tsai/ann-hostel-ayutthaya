import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { verifyGuestMagicLink } from '@/server/guest-auth'
import { Link } from '@/lib/i18n'
import { AlertTriangle } from 'lucide-react'

export default async function GuestVerifyPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string }>
}) {
  const { locale } = await params
  const { token } = await searchParams
  const t = await getTranslations({ locale, namespace: 'guest.verify' })

  if (!token) {
    return <VerifyError locale={locale} message={t('expired')} backLabel={t('backToLogin')} />
  }

  const session = await verifyGuestMagicLink(token)
  if (!session) {
    return <VerifyError locale={locale} message={t('expired')} backLabel={t('backToLogin')} />
  }

  redirect(`/${locale}/guest/profile`)
}

function VerifyError({ locale, message, backLabel }: { locale: string; message: string; backLabel: string }) {
  void locale
  return (
    <main className="min-h-[100dvh] bg-charcoal flex items-center justify-center px-5">
      <div className="text-center space-y-5">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-error/15 flex items-center justify-center">
            <AlertTriangle size={22} className="text-error" strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>
        <p className="font-body text-cream/60 max-w-sm leading-relaxed">{message}</p>
        <Link
          href="/guest/login"
          className="inline-flex items-center gap-1.5 text-sm font-body text-gold/70 hover:text-gold transition-colors"
        >
          ← {backLabel}
        </Link>
      </div>
    </main>
  )
}

import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { verifyGuestMagicLink } from '@/server/guest-auth'
import { Link } from '@/lib/i18n'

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
    return <VerifyError locale={locale} message={t('expired')} />
  }

  const session = await verifyGuestMagicLink(token)
  if (!session) {
    return <VerifyError locale={locale} message={t('expired')} />
  }

  redirect(`/${locale}/guest/profile`)
}

function VerifyError({ locale, message }: { locale: string; message: string }) {
  return (
    <main className="min-h-screen bg-cream flex items-center justify-center px-5">
      <div className="text-center space-y-4">
        <div className="text-5xl" aria-hidden="true">⚠️</div>
        <p className="font-body text-charcoal/70">{message}</p>
        <Link
          href="/guest/login"
          className="text-sm font-body text-brown hover:underline"
        >
          ← Request a new link
        </Link>
      </div>
    </main>
  )
}

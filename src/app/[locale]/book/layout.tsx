import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { ContactBooking } from '@/components/booking/ContactBooking'
import { onlineBookingEnabled } from '@/lib/online-booking'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  if (onlineBookingEnabled()) return {}
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'book.contact' })
  return { title: t('title') }
}

// Replaces the whole booking flow, so its form and live bed map are never sent
// to the browser. createPendingReservation refuses requests on its own as well.
export default function BookLayout({ children }: { children: React.ReactNode }) {
  if (onlineBookingEnabled()) return children
  return (
    <Suspense>
      <ContactBooking />
    </Suspense>
  )
}

import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { getDb } from '@/lib/db'
import { tours } from '@db/schema'
import { eq } from 'drizzle-orm'
import { TourCard } from '@/components/marketing/TourCard'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'tours' })
  return { title: t('title') }
}

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'tours' })
  let activeTours: (typeof tours.$inferSelect)[] = []
  try {
    const db = getDb()
    activeTours = await db.select().from(tours).where(eq(tours.active, true))
  } catch {
    // DB unavailable in local dev without a real database
  }

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-content mx-auto px-5 py-16">
        <header className="text-center mb-12">
          <h1 className="font-display text-4xl md:text-5xl text-brown mb-4">{t('title')}</h1>
          <p className="font-body text-lg text-charcoal/60 max-w-md mx-auto">{t('subtitle')}</p>
        </header>

        {activeTours.length === 0 ? (
          <p className="text-center text-charcoal/40 font-body py-20">No tours available at the moment.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeTours.map((tour) => {
              const title = locale === 'th' ? tour.titleTh : locale === 'zh' ? tour.titleZh : tour.titleEn
              const description =
                locale === 'th' ? tour.descriptionTh : locale === 'zh' ? tour.descriptionZh : tour.descriptionEn
              return (
                <TourCard
                  key={tour.slug}
                  locale={locale}
                  tour={{
                    slug: tour.slug,
                    title: title || tour.titleEn,
                    description: description || tour.descriptionEn,
                    durationMin: tour.durationMin,
                    priceThb: tour.priceThb,
                    maxPax: tour.maxPax,
                    coverBlobKey: tour.coverBlobKey,
                    includes: tour.includesEn,
                  }}
                />
              )
            })}
          </div>
        )}
      </div>
    </main>
  )
}

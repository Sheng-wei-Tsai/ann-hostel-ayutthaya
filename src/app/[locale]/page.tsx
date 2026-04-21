import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import Image from 'next/image'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { LotusBreak } from '@/components/brand/LotusBreak'
import { GlobeHeroWrapper } from '@/components/marketing/globe-hero/GlobeHeroWrapper'
import { AvailabilitySection } from '@/components/marketing/AvailabilitySection'
import { TourCard } from '@/components/marketing/TourCard'
import { getDb } from '@/lib/db'
import { tours, cachedEvents } from '@db/schema'
import { eq, gt } from 'drizzle-orm'
import { Link } from '@/lib/i18n'
import { ROOM_PHOTOS } from '@/lib/photos'
import { EventCard } from '@/components/marketing/EventCard'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'home.hero' })
  return { title: t('headline') }
}

// Rooms strip — static
function RoomsSection() {
  const t = useTranslations('home.rooms')

  const rooms = [
    {
      slug: 'male-dorm' as const,
      title: t('maleDorm'),
      price: 350,
    },
    {
      slug: 'female-dorm' as const,
      title: t('femaleDorm'),
      price: 350,
    },
  ]

  return (
    <section className="py-20 px-5 max-w-content mx-auto">
      <h2 className="font-display text-3xl md:text-4xl text-brown mb-12 text-center">
        {t('title')}
      </h2>
      <div className="grid md:grid-cols-2 gap-6">
        {rooms.map((room) => (
          <Link
            key={room.slug}
            href={`/rooms/${room.slug}`}
            className="group block bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-float transition-shadow duration-base"
          >
            <div className="relative aspect-[4/3] bg-sand overflow-hidden">
              <Image
                src={ROOM_PHOTOS[room.slug].hero}
                alt={room.title}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-base group-hover:scale-105"
              />
            </div>
            <div className="p-6">
              <h3 className="font-display text-xl text-brown mb-1">{room.title}</h3>
              <p className="text-sm text-charcoal/60">
                {t('from')} <strong>{room.price}</strong> THB {t('perNight')}
              </p>
              <span className="mt-4 inline-block text-sm font-body font-medium text-terracotta group-hover:underline">
                {t('viewRoom')} →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

// Amenities grid — static
function AmenitiesSection() {
  const t = useTranslations('home.amenities')

  const amenities = [
    { key: 'ac', icon: '❄️' },
    { key: 'wifi', icon: '📶' },
    { key: 'bathroom', icon: '🚿' },
    { key: 'locker', icon: '🔐' },
    { key: 'selfCheckin', icon: '🗝️' },
    { key: 'coworking', icon: '💻' },
    { key: 'tours', icon: '🏛️' },
  ] as const

  return (
    <section className="py-16 px-5 bg-sand/30">
      <div className="max-w-content mx-auto">
        <h2 className="font-display text-3xl text-brown mb-10 text-center">{t('title')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {amenities.map(({ key, icon }) => (
            <div
              key={key}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-cream text-center"
            >
              <span className="text-2xl" aria-hidden="true">{icon}</span>
              <span className="text-sm font-body text-charcoal">{t(key)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// Location section — static
function LocationSection() {
  const t = useTranslations('home.location')

  return (
    <section className="py-16 px-5 max-w-content mx-auto">
      <h2 className="font-display text-3xl text-brown mb-8 text-center">{t('title')}</h2>
      <p className="text-center text-charcoal/70 mb-6">{t('address')}</p>
      <div className="grid sm:grid-cols-3 gap-4 text-center text-sm text-charcoal/60">
        <p>{t('distance1')}</p>
        <p>{t('distance2')}</p>
        <p>{t('distance3')}</p>
      </div>
    </section>
  )
}

// Tours section — server component with DB fetch
async function ToursSection({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'home.tours' })
  let activeTours: (typeof tours.$inferSelect)[] = []
  try {
    const db = getDb()
    activeTours = await db
      .select()
      .from(tours)
      .where(eq(tours.active, true))
      .limit(3)
  } catch {
    // DB unavailable (e.g. local dev without a real DB) — hide section
  }

  if (activeTours.length === 0) return null

  return (
    <section className="py-20 px-5 bg-sand/20">
      <div className="max-w-content mx-auto">
        <div className="text-center mb-10">
          <h2 className="font-display text-3xl md:text-4xl text-brown mb-3">{t('title')}</h2>
          <p className="text-base font-body text-charcoal/60">{t('subtitle')}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {activeTours.map((tour) => {
            const title = locale === 'th' ? tour.titleTh : locale === 'zh' ? tour.titleZh : tour.titleEn
            const description =
              locale === 'th'
                ? tour.descriptionTh
                : locale === 'zh'
                  ? tour.descriptionZh
                  : tour.descriptionEn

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

        <div className="mt-10 text-center">
          <Link
            href="/tours"
            className="text-sm font-body font-medium text-terracotta hover:underline"
          >
            {t('seeAll')} →
          </Link>
        </div>
      </div>
    </section>
  )
}

// Explore & Arrive — server component previewing up to 3 cached events
async function ExploreArriveSection({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'events' })
  let upcomingEvents: (typeof cachedEvents.$inferSelect)[] = []
  try {
    const db = getDb()
    upcomingEvents = await db
      .select()
      .from(cachedEvents)
      .where(gt(cachedEvents.eventDate, new Date()))
      .orderBy(cachedEvents.eventDate)
      .limit(3)
  } catch {
    // DB unavailable — skip section
  }

  if (upcomingEvents.length === 0) return null

  return (
    <section className="py-20 px-5 bg-sand/20">
      <div className="max-w-content mx-auto">
        <div className="text-center mb-10">
          <h2 className="font-display text-3xl md:text-4xl text-brown mb-3">
            {t('sectionTitle')}
          </h2>
          <p className="text-base font-body text-charcoal/60">{t('sectionSubtitle')}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {upcomingEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/events"
            className="text-sm font-body font-medium text-terracotta hover:underline"
          >
            {t('seeAll')} →
          </Link>
        </div>
      </div>
    </section>
  )
}

// Page composition
export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  return (
    <main>
      <GlobeHeroWrapper />
      <AvailabilitySection locale={locale} />
      <RoomsSection />
      <KranokDivider />
      <AmenitiesSection />
      <LotusBreak />
      <ToursSection locale={locale} />
      <ExploreArriveSection locale={locale} />
      <LocationSection />
    </main>
  )
}

import { unstable_cache } from 'next/cache'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import Image from 'next/image'
import { Wind, Wifi, Droplets, Lock, KeyRound, Laptop, Landmark } from 'lucide-react'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { LotusBreak } from '@/components/brand/LotusBreak'
import { GlobeHeroWrapper } from '@/components/marketing/globe-hero/GlobeHeroWrapper'
import { AvailabilitySection } from '@/components/marketing/AvailabilitySection'
import { TourCard } from '@/components/marketing/TourCard'
import { CuratedEventCard } from '@/components/marketing/CuratedEventCard'
import { getDb } from '@/lib/db'
import { tours, curatedEvents } from '@db/schema'
import type { CuratedEvent } from '@db/schema'
import { eq, gt, and } from 'drizzle-orm'
import { Link } from '@/lib/i18n'
import { ROOM_PHOTOS } from '@/lib/photos'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'
import { HeroBookCta } from '@/components/marketing/HeroBookCta'
import { ReviewsStrip } from '@/components/marketing/ReviewsStrip'
import { PhotoGalleryStrip } from '@/components/marketing/PhotoGalleryStrip'
import { cn } from '@/lib/utils'
import { DURATION_ORDER } from '@/lib/itineraries'
import type { ItineraryDuration } from '@/lib/itineraries'

const HOSTEL_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'LodgingBusiness',
  name: 'UNIT 2 Hostel Ayutthaya',
  description:
    'Boutique hostel in the heart of Ayutthaya\'s UNESCO World Heritage city. 4-bed male and female dorms, co-working space, curated local tours.',
  url: 'https://unit2.co',
  telephone: '+66990022486',
  email: 'unittwo.ayu@gmail.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '77/5, Ho Rattanachai',
    addressLocality: 'Ayutthaya',
    addressRegion: 'Phra Nakhon Si Ayutthaya',
    postalCode: '13000',
    addressCountry: 'TH',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 14.3570,
    longitude: 100.5777,
  },
  priceRange: '฿',
  checkinTime: '14:00',
  checkoutTime: '12:00',
  numberOfRooms: 2,
  petsAllowed: false,
  smokingAllowed: false,
  amenityFeature: [
    { '@type': 'LocationFeatureSpecification', name: 'Free WiFi', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Air Conditioning', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Lockers', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Co-working Space', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Hot Shower', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Female-only Dorm', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'Self Check-in', value: true },
    { '@type': 'LocationFeatureSpecification', name: 'En-suite Bathroom', value: true },
  ],
  makesOffer: [
    {
      '@type': 'Offer',
      name: '4-Bed Female Dorm',
      priceCurrency: 'THB',
      price: '350',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: 350,
        priceCurrency: 'THB',
        unitText: 'per night',
      },
      availability: 'https://schema.org/InStock',
    },
    {
      '@type': 'Offer',
      name: '4-Bed Male Dorm',
      priceCurrency: 'THB',
      price: '350',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: 350,
        priceCurrency: 'THB',
        unitText: 'per night',
      },
      availability: 'https://schema.org/InStock',
    },
  ],
  sameAs: [
    'https://www.instagram.com/unit2hostelayutthaya',
    'https://www.facebook.com/Unit2HostelAyutthaya',
  ],
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const meta = await getTranslations({ locale, namespace: 'home.meta' })
  const description = meta('description')
  const title = meta('title')
  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: '/en',
        th: '/th',
        'zh-CN': '/zh',
        'x-default': '/en',
      },
    },
    openGraph: {
      title,
      description,
      type: 'website',
      locale,
      siteName: 'UNIT 2 Hostel Ayutthaya',
      url: `/${locale}`,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  }
}

// Rooms strip — editorial horizontal split cards
function RoomsSection() {
  const t = useTranslations('home.rooms')

  // All room photography is portrait (3:4) — a single photo in the wide panel
  // crops to a confusing close-up band. Two side-by-side portraits keep each
  // cell near its native ratio: the dorm entrance sign + a bed detail.
  const rooms = [
    {
      slug: 'male-dorm' as const,
      title: t('maleDorm'),
      price: 350,
      photos: [ROOM_PHOTOS['male-dorm'].gallery[2], ROOM_PHOTOS['male-dorm'].gallery[0]],
    },
    {
      slug: 'female-dorm' as const,
      title: t('femaleDorm'),
      price: 350,
      photos: [ROOM_PHOTOS['female-dorm'].gallery[2], ROOM_PHOTOS['female-dorm'].gallery[0]],
    },
  ]

  return (
    <section className="py-16 sm:py-20 md:py-24 px-5 max-w-content mx-auto">
      <RevealOnScroll className="text-center mb-10 sm:mb-14 md:mb-16">
        <div className="section-rule">
          <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
        </div>
        <h2 className="font-display text-3xl md:text-5xl text-brown leading-tight">{t('title')}</h2>
      </RevealOnScroll>

      <div className="space-y-5 sm:space-y-7">
        {rooms.map((room, i) => (
          <RevealOnScroll key={room.slug} delay={i * 80}>
            <Link href={`/rooms/${room.slug}`} className="group block">
              <div
                className={cn(
                  'grid md:grid-cols-5 overflow-hidden rounded-2xl sm:rounded-3xl shadow-card hover:shadow-float transition-shadow duration-slow md:min-h-[380px]',
                  i % 2 === 1 && 'md:[&>*:first-child]:order-2',
                )}
              >
                {/* Image panel — 3/5 width, diptych of two portrait photos */}
                <div className="relative md:col-span-3 h-64 sm:h-72 md:h-full overflow-hidden bg-sand grid grid-cols-2 gap-px">
                  {room.photos.map((src, pi) => (
                    <div key={src} className="relative overflow-hidden">
                      <Image
                        src={src}
                        alt={pi === 0 ? room.title : ''}
                        fill
                        sizes="(min-width: 768px) 30vw, 50vw"
                        className="object-cover card-image-zoom"
                      />
                    </div>
                  ))}
                  {/* Directional gradient for visual continuity with text panel */}
                  <div
                    className={cn(
                      'absolute inset-0 pointer-events-none',
                      i % 2 === 0
                        ? 'bg-gradient-to-r from-transparent to-charcoal/10'
                        : 'bg-gradient-to-l from-transparent to-charcoal/10',
                    )}
                  />
                </div>

                {/* Text panel — 2/5 width */}
                <div className="md:col-span-2 bg-cream flex flex-col justify-center px-5 py-7 sm:px-8 sm:py-9 lg:px-14 lg:py-12">
                  {/* Gold accent rule */}
                  <div className="w-10 h-px bg-gold mb-7 opacity-70" />

                  <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl text-brown leading-tight mb-5 sm:mb-6">
                    {room.title}
                  </h3>

                  {/* Price display */}
                  <div className="flex items-baseline gap-1.5 mb-6 sm:mb-8">
                    <span className="font-body text-xs uppercase tracking-widest text-charcoal/45 mr-1">
                      {t('from')}
                    </span>
                    <span className="font-display text-4xl text-gold leading-none font-normal">
                      {room.price}
                    </span>
                    <span className="font-body text-xs text-charcoal/50 ml-1">
                      THB {t('perNight')}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-2 text-sm font-body font-semibold text-terracotta tracking-wide group-hover:gap-3 transition-all duration-fast">
                    {t('viewRoom')}
                    <span aria-hidden="true" className="text-base">→</span>
                  </span>
                </div>
              </div>
            </Link>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  )
}

// Amenities — dark editorial section with Lucide icons
function AmenitiesSection() {
  const t = useTranslations('home.amenities')

  const amenities = [
    { key: 'ac' as const, Icon: Wind },
    { key: 'wifi' as const, Icon: Wifi },
    { key: 'bathroom' as const, Icon: Droplets },
    { key: 'locker' as const, Icon: Lock },
    { key: 'selfCheckin' as const, Icon: KeyRound },
    { key: 'coworking' as const, Icon: Laptop },
    { key: 'tours' as const, Icon: Landmark },
  ]

  return (
    <section className="py-16 sm:py-20 md:py-24 px-5 bg-charcoal">
      <div className="max-w-content mx-auto">
        <RevealOnScroll className="text-center mb-10 sm:mb-14 md:mb-16">
          <div className="section-rule">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/50" />
          </div>
          <h2 className="font-display text-3xl md:text-5xl text-cream leading-tight">{t('title')}</h2>
        </RevealOnScroll>

        <div className="grid sm:grid-cols-2 gap-x-16">
          {amenities.map(({ key, Icon }, i) => (
            <RevealOnScroll key={key} delay={i * 55}>
              <div className="flex items-center gap-4 sm:gap-5 py-4 sm:py-6 border-b border-cream/[0.07] group">
                <span className="font-display text-xs text-gold/35 w-6 shrink-0 tabular-nums select-none">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <Icon size={17} className="text-gold/60 shrink-0 group-hover:text-gold/80 transition-colors duration-fast" strokeWidth={1.25} />
                <span className="font-body text-sm font-medium text-cream/70 tracking-wide group-hover:text-cream/95 transition-colors duration-fast">
                  {t(key)}
                </span>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  )
}

// Location section — two-column editorial layout
function LocationSection() {
  const t = useTranslations('home.location')

  const distances = [t('distance1'), t('distance2'), t('distance3')]

  return (
    <section className="py-16 sm:py-20 md:py-24 px-5 max-w-content mx-auto">
      <div className="flex flex-col lg:flex-row gap-10 sm:gap-14 lg:gap-20">
        {/* Left: heading + address */}
        <RevealOnScroll className="lg:w-[38%] shrink-0">
          <div className="section-rule justify-start mb-4">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 className="font-display text-3xl md:text-5xl text-brown leading-tight mb-5">
            {t('title')}
          </h2>
          <p className="font-body text-base text-charcoal/55 leading-relaxed">
            {t('address')}
          </p>
        </RevealOnScroll>

        {/* Right: distance callouts */}
        <div className="flex-1 border-t border-sand pt-1">
          {distances.map((text, i) => (
            <RevealOnScroll key={i} delay={i * 110}>
              <div className="flex items-start gap-4 sm:gap-5 py-5 sm:py-7 border-b border-sand/70">
                <div className="mt-1 w-2 h-2 rounded-full bg-gold/50 shrink-0" />
                <p className="font-body text-base text-charcoal/65 leading-relaxed">{text}</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
      </div>
    </section>
  )
}

// Static fallback tours — shown when DB is unavailable
const STATIC_TOURS: Record<string, {
  en: { title: string; description: string; includes: string[] }
  th: { title: string; description: string; includes: string[] }
  zh: { title: string; description: string; includes: string[] }
  'zh-TW': { title: string; description: string; includes: string[] }
  durationMin: number
  priceThb: number
  maxPax: number
  coverBlobKey: string
}> = {
  'city-culture': {
    en: {
      title: 'City & Culture',
      description: 'Pedal through Ayutthaya\'s UNESCO World Heritage temples, golden spires, and ancient palace grounds with a local guide.',
      includes: ['Bicycle hire', 'Local guide', 'Temple water'],
    },
    th: {
      title: 'เมืองและวัฒนธรรม',
      description: 'ปั่นจักรยานผ่านวัดวาอารามมรดกโลก UNESCO เจดีย์สีทอง และพระราชวังโบราณพร้อมไกด์ท้องถิ่น',
      includes: ['เช่าจักรยาน', 'ไกด์ท้องถิ่น', 'น้ำดื่ม'],
    },
    zh: {
      title: '城市与文化',
      description: '骑车穿越大城府联合国教科文组织世界遗产寺庙、金色尖塔和古代宫殿，本地导游全程陪伴。',
      includes: ['自行车租赁', '本地导游', '饮用水'],
    },
    'zh-TW': {
      title: '城市與文化',
      description: '騎車穿越大城府聯合國教科文組織世界遺產寺廟、金色尖塔和古代宮殿，本地導遊全程陪伴。',
      includes: ['自行車租賃', '本地導遊', '飲用水'],
    },
    durationMin: 180,
    priceThb: 499,
    maxPax: 12,
    coverBlobKey: 'city-culture-hero.jpg',
  },
  'colors': {
    en: {
      title: 'Colours of Ayutthaya',
      description: 'Discover hidden canals, the Dutch trading post museum, and riverside temples painted in the golden hues of history.',
      includes: ['Bicycle hire', 'Museum entry', 'Local guide'],
    },
    th: {
      title: 'สีสันแห่งอยุธยา',
      description: 'ค้นพบคลองซ่อนเร้น พิพิธภัณฑ์บ้านฮอลันดา และวัดริมแม่น้ำที่เปล่งประกายด้วยสีทองแห่งประวัติศาสตร์',
      includes: ['เช่าจักรยาน', 'ค่าเข้าพิพิธภัณฑ์', 'ไกด์ท้องถิ่น'],
    },
    zh: {
      title: '大城的色彩',
      description: '探索隐秘运河、荷兰贸易站博物馆和沐浴在历史金色光辉中的河边寺庙。',
      includes: ['自行车租赁', '博物馆门票', '本地导游'],
    },
    'zh-TW': {
      title: '大城的色彩',
      description: '探索隱秘運河、荷蘭貿易站博物館和沐浴在歷史金色光輝中的河邊寺廟。',
      includes: ['自行車租賃', '博物館門票', '本地導遊'],
    },
    durationMin: 210,
    priceThb: 599,
    maxPax: 10,
    coverBlobKey: 'colors-baan-hollanda.jpg',
  },
  'sunset': {
    en: {
      title: 'Sunset & Sampan',
      description: 'End the day cycling to the finest sunset viewpoints, then glide back by longtail boat as Ayutthaya\'s temples glow gold.',
      includes: ['Bicycle hire', 'Boat ride', 'Riverside dinner'],
    },
    th: {
      title: 'พระอาทิตย์ตกและเรือสำปั้น',
      description: 'ปิดท้ายวันด้วยการปั่นจักรยานสู่จุดชมพระอาทิตย์ตกที่สวยที่สุด แล้วล่องเรือหางยาวกลับมาขณะวัดต่างๆ เปล่งแสงทอง',
      includes: ['เช่าจักรยาน', 'ล่องเรือ', 'อาหารเย็นริมน้ำ'],
    },
    zh: {
      title: '日落与长尾船',
      description: '骑车前往最佳日落观景点结束完美一天，再乘坐长尾船在寺庙金光中悠然返回。',
      includes: ['自行车租赁', '船游', '河边晚餐'],
    },
    'zh-TW': {
      title: '日落與長尾船',
      description: '騎車前往最佳日落觀景點結束完美一天，再乘坐長尾船在寺廟金光中悠然返回。',
      includes: ['自行車租賃', '船遊', '河邊晚餐'],
    },
    durationMin: 240,
    priceThb: 799,
    maxPax: 8,
    coverBlobKey: 'sunset-temple.jpg',
  },
}

// Tours section — server component with DB fetch + static fallback
const getActiveTours = unstable_cache(
  async () => {
    const db = getDb()
    return db.select().from(tours).where(eq(tours.active, true)).limit(3)
  },
  ['home-tours'],
  { revalidate: 86400 },
)

async function ToursSection({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'home.tours' })
  let activeTours: (typeof tours.$inferSelect)[] = []
  try {
    activeTours = await getActiveTours()
  } catch {
    // DB unavailable — fall back to static data below
  }

  const localeKey = (locale === 'zh-TW' ? 'zh-TW' : locale === 'zh' ? 'zh' : locale === 'th' ? 'th' : 'en') as keyof typeof STATIC_TOURS['city-culture']

  const tourCards: React.ComponentProps<typeof TourCard>['tour'][] =
    activeTours.length > 0
      ? activeTours.map((tour) => {
          const title = locale === 'th' ? tour.titleTh : locale === 'zh' ? tour.titleZh : tour.titleEn
          const description =
            locale === 'th'
              ? tour.descriptionTh
              : locale === 'zh'
                ? tour.descriptionZh
                : tour.descriptionEn
          return {
            slug: tour.slug,
            title: title || tour.titleEn,
            description: description || tour.descriptionEn,
            durationMin: tour.durationMin,
            priceThb: tour.priceThb,
            maxPax: tour.maxPax,
            coverBlobKey: tour.coverBlobKey,
            includes: tour.includesEn,
          }
        })
      : Object.entries(STATIC_TOURS).map(([slug, data]) => {
          const lc = data[localeKey] as { title: string; description: string; includes: string[] }
          return {
            slug,
            title: lc.title,
            description: lc.description,
            durationMin: data.durationMin,
            priceThb: data.priceThb,
            maxPax: data.maxPax,
            coverBlobKey: data.coverBlobKey,
            includes: lc.includes,
          }
        })

  return (
    <section className="py-16 sm:py-20 md:py-24 bg-sand/20">
      <div className="max-w-content mx-auto px-5 md:px-0">
        <RevealOnScroll className="text-center mb-8 sm:mb-12 px-5 md:px-0">
          <div className="section-rule">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 className="font-display text-3xl md:text-5xl text-brown leading-tight mb-3">{t('title')}</h2>
          <p className="text-base font-body text-charcoal/55">{t('subtitle')}</p>
        </RevealOnScroll>

        {/* Mobile: horizontal snap carousel. Desktop: grid with featured spanning. */}
        <div className="flex md:hidden gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pb-2 -mx-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tourCards.map((tour) => (
            <div key={tour.slug} className="shrink-0 w-[82%] snap-start">
              <TourCard locale={locale} tour={tour} variant="default" />
            </div>
          ))}
        </div>
        <div className="hidden md:grid md:grid-cols-2 gap-6 px-5 md:px-5">
          {tourCards.map((tour, i) => (
            <RevealOnScroll key={tour.slug} delay={i * 60} className={cn(i === 0 && 'md:col-span-2')}>
              <TourCard locale={locale} tour={tour} variant={i === 0 ? 'featured' : 'default'} />
            </RevealOnScroll>
          ))}
        </div>

        <div className="mt-8 sm:mt-10 text-center">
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

// Static events for homepage fallback — 3 highest-impact Thai events
function nextHomepageEvent(month: number, day: number): Date {
  const now = new Date()
  const candidate = new Date(Date.UTC(now.getFullYear(), month, day, 10, 0, 0))
  return candidate > now ? candidate : new Date(Date.UTC(now.getFullYear() + 1, month, day, 10, 0, 0))
}

const STATIC_HOME_EVENTS: Omit<CuratedEvent, 'id' | 'createdAt' | 'updatedAt' | 'externalId'>[] = [
  {
    titleEn: 'Songkran Festival (Thai New Year)',
    titleTh: 'เทศกาลสงกรานต์ (ปีใหม่ไทย)',
    titleZh: '宋干节（泰国新年）',
    descriptionEn: "Thailand's most celebrated festival. Water fights and Buddhist ceremonies. Ayutthaya's celebrations are among the most authentic in the country.",
    descriptionTh: 'เทศกาลที่ยิ่งใหญ่ที่สุดของไทย การเล่นน้ำและพิธีกรรมทางพุทธศาสนา',
    descriptionZh: '泰国最隆重的节日，包括泼水和佛教祈福仪式。大城的庆祝活动最具传统特色。',
    venue: 'Ayutthaya Historical Park', city: 'Ayutthaya',
    eventDate: nextHomepageEvent(3, 13), endDate: nextHomepageEvent(3, 15),
    imageUrl: null, ticketUrl: 'https://tourismthailand.org',
    priceMin: null, category: 'festival', source: 'admin', active: true,
  },
  {
    titleEn: 'Loi Krathong — Festival of Lights',
    titleTh: 'เทศกาลลอยกระทง',
    titleZh: '水灯节',
    descriptionEn: 'Lanterns fill the sky as locals float krathong down the Chao Phraya River. One of the most magical nights in Thailand.',
    descriptionTh: 'โคมไฟเต็มท้องฟ้า ชาวบ้านลอยกระทงตามแม่น้ำเจ้าพระยา',
    descriptionZh: '人们在昭披耶河上漂放莲花形水灯，夜空中灯笼飞舞。',
    venue: 'Ayutthaya Historical Park & Chao Phraya Riverside', city: 'Ayutthaya',
    eventDate: nextHomepageEvent(10, 5), endDate: null,
    imageUrl: null, ticketUrl: 'https://tourismthailand.org',
    priceMin: null, category: 'festival', source: 'admin', active: true,
  },
  {
    titleEn: 'Ayutthaya World Heritage Fair',
    titleTh: 'งานมรดกโลกอยุธยา',
    titleZh: '大城世界遗产博览会',
    descriptionEn: 'Annual cultural fair with sound & light shows on ancient temples, traditional performances, and Thai cuisine.',
    descriptionTh: 'งานวัฒนธรรมประจำปี มีการแสดงแสงเสียงที่โบราณสถาน',
    descriptionZh: '一年一度的文化盛会，有古迹声光表演和泰国美食。',
    venue: 'Ayutthaya Historical Park', city: 'Ayutthaya',
    eventDate: nextHomepageEvent(11, 16), endDate: nextHomepageEvent(11, 26),
    imageUrl: null, ticketUrl: 'https://tourismthailand.org',
    priceMin: null, category: 'cultural', source: 'admin', active: true,
  },
]

// Explore & Arrive — previews 3 upcoming curated events with static fallback
const getHomepageEvents = unstable_cache(
  async () => {
    const db = getDb()
    const now = new Date()
    return db
      .select()
      .from(curatedEvents)
      .where(and(gt(curatedEvents.eventDate, now), curatedEvents.active))
      .orderBy(curatedEvents.eventDate)
      .limit(3)
  },
  ['home-events'],
  { revalidate: 3600 },
)

async function ExploreArriveSection({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'events' })
  const now = new Date()
  let upcomingEvents: (typeof curatedEvents.$inferSelect)[] = []

  try {
    upcomingEvents = await getHomepageEvents()
  } catch {
    // DB unavailable — use static fallback
  }

  if (upcomingEvents.length === 0) {
    upcomingEvents = STATIC_HOME_EVENTS.map((e, i) => ({
      ...e,
      id: -(i + 1),
      createdAt: now,
      updatedAt: now,
      externalId: null,
    }))
  }

  return (
    <section className="py-16 sm:py-20 md:py-24 px-5 bg-sand/20">
      <div className="max-w-content mx-auto">
        <RevealOnScroll className="text-center mb-8 sm:mb-12">
          <div className="section-rule">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 className="font-display text-3xl md:text-5xl text-brown leading-tight mb-3">
            {t('sectionTitle')}
          </h2>
          <p className="text-base font-body text-charcoal/55">{t('sectionSubtitle')}</p>
        </RevealOnScroll>

        <div className="divide-y divide-gold/20 border border-gold/15 rounded-2xl px-4 sm:px-6 md:px-10 bg-cream/60">
          {upcomingEvents.map((event, i) => (
            <RevealOnScroll key={event.id} delay={i * 80}>
              <CuratedEventCard event={event} locale={locale as 'en' | 'th' | 'zh' | 'zh-TW'} variant="list" />
            </RevealOnScroll>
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

// "How long are you staying?" strip — links into /plan-around with pre-selected duration
function PlanAroundStrip() {
  const t = useTranslations('plan')

  const durationLabels: Record<ItineraryDuration, string> = {
    '3hr': t('duration.3hr'),
    '6hr': t('duration.6hr'),
    '1d':  t('duration.1d'),
    '2d':  t('duration.2d'),
    '3d':  t('duration.3d'),
  }

  return (
    <section className="py-14 sm:py-16 md:py-20 px-5 bg-cream border-y border-sand/50">
      <div className="max-w-content mx-auto">
        <RevealOnScroll className="text-center mb-8 sm:mb-10">
          <div className="section-rule">
            <div className="w-1.5 h-1.5 rounded-full bg-gold/60" />
          </div>
          <h2 className="font-display text-3xl md:text-4xl text-brown mb-3">
            {t('homePlanTitle')}
          </h2>
          <p className="font-body text-sm text-charcoal/50">
            {t('homePlanSubtitle')}
          </p>
        </RevealOnScroll>

        {/* Mobile: horizontal snap scroll — keeps 5 items on one row, swipable */}
        <div className="sm:hidden -mx-5">
          <div className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {DURATION_ORDER.map((d) => (
              <Link
                key={d}
                href={`/plan-around?duration=${d}`}
                className={cn(
                  'shrink-0 snap-start font-body text-sm px-5 py-2.5 rounded-full border transition-all duration-fast active:scale-[0.97]',
                  'bg-transparent text-charcoal/70 border-sand hover:bg-brown hover:text-cream hover:border-brown shadow-sm',
                )}
              >
                {durationLabels[d]}
              </Link>
            ))}
          </div>
        </div>

        {/* Desktop: wrap, centered */}
        <div className="hidden sm:flex flex-wrap gap-3 justify-center">
          {DURATION_ORDER.map((d, i) => (
            <RevealOnScroll key={d} delay={i * 50}>
              <Link
                href={`/plan-around?duration=${d}`}
                className={cn(
                  'inline-flex items-center justify-center font-body text-sm px-6 py-3 rounded-full border transition-all duration-fast active:scale-[0.97]',
                  'bg-transparent text-charcoal/70 border-sand hover:bg-brown hover:text-cream hover:border-brown shadow-sm hover:shadow-float',
                )}
              >
                {durationLabels[d]}
              </Link>
            </RevealOnScroll>
          ))}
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

  // Enrich JSON-LD with live Google Places data — no user input, only our DB cache
  const hostelPlaceId = process.env.GOOGLE_HOSTEL_PLACE_ID
  const enrichedJsonLd: Record<string, unknown> = { ...HOSTEL_JSONLD }

  if (hostelPlaceId) {
    const { getDb } = await import('@/lib/db')
    const { cachedPlaceDetails } = await import('@db/schema')
    const { eq } = await import('drizzle-orm')
    const db = getDb()
    const [hostel] = await db
      .select()
      .from(cachedPlaceDetails)
      .where(eq(cachedPlaceDetails.placeId, hostelPlaceId))
      .limit(1)

    if (hostel) {
      if (hostel.lat && hostel.lng) {
        enrichedJsonLd.geo = { '@type': 'GeoCoordinates', latitude: hostel.lat, longitude: hostel.lng }
      }
      if (hostel.rating && hostel.userRatingCount) {
        enrichedJsonLd.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: hostel.rating,
          reviewCount: hostel.userRatingCount,
          bestRating: 5,
          worstRating: 1,
        }
      }
    }
  }

  const jsonLdString = JSON.stringify(enrichedJsonLd)

  return (
    <main>
      {/* eslint-disable-next-line react/no-danger */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString }} />
      <HeroBookCta />
      <GlobeHeroWrapper />
      <AvailabilitySection />
      <RoomsSection />
      <KranokDivider />
      <AmenitiesSection />
      <PhotoGalleryStrip />
      <LotusBreak />
      <ReviewsStrip />
      <PlanAroundStrip />
      <ToursSection locale={locale} />
      <ExploreArriveSection locale={locale} />
      <LocationSection />
    </main>
  )
}

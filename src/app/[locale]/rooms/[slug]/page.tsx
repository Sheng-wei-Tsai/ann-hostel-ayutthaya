import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { getDb } from '@/lib/db'
import { rooms, beds } from '@db/schema'
import { eq } from 'drizzle-orm'
import { Link } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { PhotoGallery } from '@/components/marketing/PhotoGallery'
import { ROOM_PHOTOS } from '@/lib/photos'

const VALID_SLUGS = ['male-dorm', 'female-dorm'] as const
type RoomSlug = (typeof VALID_SLUGS)[number]

export function generateStaticParams() {
  return VALID_SLUGS.map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}): Promise<Metadata> {
  const { locale, slug } = await params
  const label = slug === 'male-dorm'
    ? (locale === 'th' ? 'ห้องนอนรวมชาย' : locale === 'zh' ? '男生宿舍' : 'Male Dormitory')
    : (locale === 'th' ? 'ห้องนอนรวมหญิง' : locale === 'zh' ? '女生宿舍' : 'Female Dormitory')
  return { title: label }
}

export default async function RoomPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>
}) {
  const { locale, slug } = await params
  if (!VALID_SLUGS.includes(slug as RoomSlug)) notFound()

  const t = await getTranslations({ locale, namespace: 'rooms' })
  const db = getDb()

  // Static fallback data used when DB is unavailable (local dev without a database).
  const FALLBACK_ROOMS: Record<RoomSlug, { gender: 'male' | 'female'; priceThb: number; descriptionEn: string; descriptionTh: string; descriptionZh: string; amenitiesEn: string[]; amenitiesTh: string[]; amenitiesZh: string[] }> = {
    'male-dorm': {
      gender: 'male',
      priceThb: 350,
      descriptionEn: 'A cozy 4-bed male dormitory with bunk beds, air conditioning, and secure lockers.',
      descriptionTh: 'ห้องนอนรวมชาย 4 เตียง พร้อมเตียงสองชั้น แอร์ และล็อคเกอร์นิรภัย',
      descriptionZh: '舒适的男生四人宿舍，配有上下铺床、空调和安全储物柜。',
      amenitiesEn: ['Air conditioning', 'Personal locker', 'Reading light', 'Power outlet'],
      amenitiesTh: ['เครื่องปรับอากาศ', 'ล็อคเกอร์ส่วนตัว', 'ไฟอ่านหนังสือ', 'ปลั๊กไฟ'],
      amenitiesZh: ['空调', '个人储物柜', '阅读灯', '电源插座'],
    },
    'female-dorm': {
      gender: 'female',
      priceThb: 350,
      descriptionEn: 'A peaceful 4-bed female dormitory with single beds, air conditioning, and secure lockers.',
      descriptionTh: 'ห้องนอนรวมหญิง 4 เตียง เงียบสงบ พร้อมเตียงเดี่ยว แอร์ และล็อคเกอร์นิรภัย',
      descriptionZh: '宁静的女生四人宿舍，配有单人床、空调和安全储物柜。',
      amenitiesEn: ['Air conditioning', 'Personal locker', 'Reading light', 'Power outlet'],
      amenitiesTh: ['เครื่องปรับอากาศ', 'ล็อคเกอร์ส่วนตัว', 'ไฟอ่านหนังสือ', 'ปลั๊กไฟ'],
      amenitiesZh: ['空调', '个人储物柜', '阅读灯', '电源插座'],
    },
  }
  const FALLBACK_BEDS: Record<RoomSlug, string[]> = {
    'male-dorm': ['A', 'B', 'C', 'D'],
    'female-dorm': ['A', 'B', 'C', 'D'],
  }

  let room: (typeof rooms.$inferSelect) | undefined
  let bedList: (typeof beds.$inferSelect)[] = []
  try {
    ;[room] = await db.select().from(rooms).where(eq(rooms.code, slug)).limit(1)
    if (room) {
      bedList = await db.select().from(beds).where(eq(beds.roomId, room.id))
    }
  } catch {
    // DB unavailable — render with static fallback instead of 404
  }

  const fallback = FALLBACK_ROOMS[slug as RoomSlug]
  // Use DB data if available, otherwise static fallback
  const roomData = room ?? { ...fallback, code: slug }
  const resolvedBedList = bedList.length > 0
    ? bedList
    : FALLBACK_BEDS[slug as RoomSlug].map((label, i) => ({ id: i, label, roomId: 0, status: 'active' as const }))

  const description =
    locale === 'th' ? roomData.descriptionTh : locale === 'zh' ? roomData.descriptionZh : roomData.descriptionEn
  const amenities =
    locale === 'th' ? roomData.amenitiesTh : locale === 'zh' ? roomData.amenitiesZh : roomData.amenitiesEn
  const title =
    slug === 'male-dorm'
      ? (locale === 'th' ? 'ห้องนอนรวมชาย' : locale === 'zh' ? '男生宿舍' : 'Male Dormitory')
      : (locale === 'th' ? 'ห้องนอนรวมหญิง' : locale === 'zh' ? '女生宿舍' : 'Female Dormitory')

  const photos = ROOM_PHOTOS[slug as keyof typeof ROOM_PHOTOS]
  const galleryImages = photos.gallery.map((src, i) => ({
    src,
    alt: `${title} — photo ${i + 1}`,
  }))

  return (
    <main className="min-h-[100dvh] bg-cream">
      {/* Hero — wider on desktop, taller on mobile so text overlay breathes */}
      <div className="aspect-[4/3] sm:aspect-[16/9] md:aspect-[21/9] bg-sand relative overflow-hidden">
        <Image
          src={photos.hero}
          alt={title}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 flex items-end p-5 sm:p-8 bg-gradient-to-t from-charcoal/60 via-charcoal/15 to-transparent">
          <div>
            <Badge variant="celadon" className="mb-3">
              {roomData.gender === 'male' ? t('male') : t('female')} {t('dormitory')}
            </Badge>
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl text-cream leading-tight">{title}</h1>
            <p className="font-body text-cream/80 mt-2">
              {t('pricePerNight', { price: roomData.priceThb })}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-content mx-auto px-5 py-10 sm:py-12 grid md:grid-cols-3 gap-8 md:gap-10">
        {/* Left: description + amenities — order-2 on mobile so booking panel surfaces first */}
        <div className="md:col-span-2 order-2 md:order-1 space-y-8">
          <p className="font-body text-charcoal/70 leading-relaxed text-base">{description}</p>

          <PhotoGallery images={galleryImages} />

          <KranokDivider />

          <section>
            <h2 className="font-display text-2xl text-brown mb-5">{t('amenities')}</h2>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
              {amenities.map((item, i) => (
                <li key={item} className="flex items-start gap-3">
                  <span className="font-body text-[11px] font-medium text-gold/70 tabular-nums leading-5 shrink-0 w-5 text-right">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm font-body text-charcoal/70">{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl text-brown mb-5">{t('houseRules')}</h2>
            <ul className="space-y-2">
              {Object.values(t.raw('houseRulesList') as Record<string, string>).map((rule) => (
                <li key={rule} className="flex items-start gap-2 text-sm font-body text-charcoal/70">
                  <span className="text-gold mt-0.5 shrink-0">•</span>
                  {rule}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right: booking panel — order-1 on mobile (above content) */}
        <aside className="md:col-span-1 order-1 md:order-2">
          <div className="md:sticky md:top-24 rounded-2xl border border-sand bg-cream shadow-card p-5 sm:p-6 space-y-4">
            <div>
              <p className="text-sm font-body font-medium text-charcoal/70 mb-3">{t('selectBed')}</p>
              <div className="grid grid-cols-4 gap-2">
                {resolvedBedList.map((bed) => {
                  const isActive = bed.status === 'active'
                  if (isActive) {
                    return (
                      <Link
                        key={bed.id}
                        href={`/book?room=${slug}&bed=${bed.label}`}
                        title={t('available')}
                        className="group flex items-center justify-center rounded-xl border-2 border-success/40 bg-success/10 p-3 text-center hover:border-brown hover:bg-brown transition-all duration-fast"
                      >
                        <span className="font-display text-lg text-success group-hover:text-cream leading-none">
                          {bed.label}
                        </span>
                      </Link>
                    )
                  }
                  return (
                    <div
                      key={bed.id}
                      title={t('maintenance')}
                      className="flex items-center justify-center rounded-xl border-2 border-sand/40 bg-sand/20 p-3 text-center cursor-not-allowed opacity-50"
                    >
                      <span className="font-display text-lg text-charcoal/30 leading-none">
                        {bed.label}
                      </span>
                    </div>
                  )
                })}
              </div>
              <p className="text-xs font-body text-charcoal/40 text-center mt-3">
                {t('selectDates')}
              </p>
            </div>

            <Button asChild size="lg" className="w-full">
              <Link href={`/book?room=${slug}`}>{t('bookThisRoom')}</Link>
            </Button>
          </div>
        </aside>
      </div>
    </main>
  )
}

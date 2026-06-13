import { unstable_cache } from 'next/cache'
import { getTranslations } from 'next-intl/server'
import type { Metadata } from 'next'
import { gt, and } from 'drizzle-orm'
import { getDb } from '@/lib/db'
import { cachedAttractions, cachedEvents, cachedFlights, curatedEvents, scheduledFlights } from '@db/schema'
import type { CuratedEvent } from '@db/schema'
import { getGuestSession } from '@/server/guest-auth'
import { EventsFlightsTabs } from '@/components/marketing/EventsFlightsTabs'
import { AttractionsNearby } from '@/components/marketing/AttractionsNearby'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { Link } from '@/lib/i18n'
import { fetchWikimediaImage, buildImageQuery } from '@/lib/wikimedia-image'

type Locale = 'en' | 'th' | 'zh' | 'zh-TW'

// ─── Static curated events — shown when DB is unavailable ─────────────────────
// Dates use next upcoming occurrence relative to runtime.
// Images fetched from Wikipedia (server-side, cached 24h).
function nextOccurrence(month: number, day: number): Date {
  const now = new Date()
  const year = now.getFullYear()
  const candidate = new Date(Date.UTC(year, month, day, 10, 0, 0))
  return candidate > now ? candidate : new Date(Date.UTC(year + 1, month, day, 10, 0, 0))
}

const STATIC_EVENT_DEFS = [
  {
    titleEn: 'Songkran Festival (Thai New Year)',
    titleTh: 'เทศกาลสงกรานต์ (ปีใหม่ไทย)',
    titleZh: '宋干节（泰国新年）',
    descriptionEn: "Thailand's most celebrated festival. Water fights, sand chedis, and Buddhist merit-making ceremonies. Ayutthaya's celebrations are among the most authentic in the country.",
    descriptionTh: 'เทศกาลที่ยิ่งใหญ่ที่สุดของไทย มีการเล่นน้ำ ก่อเจดีย์ทราย และพิธีกรรมทางพุทธศาสนา',
    descriptionZh: '泰国最隆重的节日，包括泼水、堆沙制佛塔和佛教祈福仪式。',
    venue: 'Ayutthaya Historical Park',
    city: 'Ayutthaya',
    eventDate: nextOccurrence(3, 13),
    endDate: nextOccurrence(3, 15),
    ticketUrl: 'https://tourismthailand.org',
    priceMin: null,
    category: 'festival' as const,
    wikiArticle: 'Songkran_(Thailand)',
  },
  {
    titleEn: 'Loi Krathong — Festival of Lights',
    titleTh: 'เทศกาลลอยกระทง',
    titleZh: '水灯节',
    descriptionEn: 'Lanterns fill the night sky as locals float krathong down the Chao Phraya River to honour the water spirit. One of the most magical nights in Thailand.',
    descriptionTh: 'โคมไฟเต็มท้องฟ้ายามค่ำ ชาวบ้านลอยกระทงตามแม่น้ำเจ้าพระยาเพื่อสักการะพระแม่คงคา',
    descriptionZh: '人们在昭披耶河上漂放莲花形水灯，向水神致敬，夜空中灯笼飞舞。',
    venue: 'Ayutthaya Historical Park & Chao Phraya Riverside',
    city: 'Ayutthaya',
    eventDate: nextOccurrence(10, 5),
    endDate: null,
    ticketUrl: 'https://tourismthailand.org',
    priceMin: null,
    category: 'festival' as const,
    wikiArticle: 'Loi_Krathong',
  },
  {
    titleEn: 'Ayutthaya World Heritage Fair',
    titleTh: 'งานมรดกโลกอยุธยา',
    titleZh: '大城世界遗产博览会',
    descriptionEn: 'Annual cultural fair celebrating the UNESCO World Heritage listing. Sound & light shows on ancient temples, traditional performances, handicraft markets, and Thai cuisine.',
    descriptionTh: 'งานวัฒนธรรมประจำปีเฉลิมฉลองมรดกโลก UNESCO มีการแสดงแสงเสียงที่โบราณสถาน',
    descriptionZh: '一年一度的文化盛会，庆祝大城被列为联合国教科文组织世界遗产。',
    venue: 'Ayutthaya Historical Park',
    city: 'Ayutthaya',
    eventDate: nextOccurrence(11, 16),
    endDate: nextOccurrence(11, 26),
    ticketUrl: 'https://tourismthailand.org',
    priceMin: null,
    category: 'cultural' as const,
    wikiArticle: 'Ayutthaya_historical_park',
  },
  {
    titleEn: 'Makha Bucha Day',
    titleTh: 'วันมาฆบูชา',
    titleZh: '万佛节',
    descriptionEn: 'One of the most important Buddhist holidays. Candlelight processions circle the temples after dark. The atmosphere at Wat Rachaburana is deeply moving.',
    descriptionTh: 'หนึ่งในวันสำคัญทางพุทธศาสนา มีการเวียนเทียนรอบวิหารยามค่ำ',
    descriptionZh: '最重要的佛教节日之一，夜晚在寺庙周围举行烛光绕行仪式。',
    venue: 'Wat Rachaburana, Ayutthaya',
    city: 'Ayutthaya',
    eventDate: nextOccurrence(1, 12),
    endDate: null,
    ticketUrl: null,
    priceMin: null,
    category: 'cultural' as const,
    wikiArticle: 'Makha_Bucha',
  },
  {
    titleEn: 'Visakha Bucha Day',
    titleTh: 'วันวิสาขบูชา',
    titleZh: '卫塞节',
    descriptionEn: "The holiest day in Buddhism — marking the Buddha's birth, enlightenment, and passing. Candlelight processions at Ayutthaya's temples draw thousands of worshippers.",
    descriptionTh: 'วันที่ศักดิ์สิทธิ์ที่สุดในพุทธศาสนา การเวียนเทียนที่วัดในอยุธยาดึงดูดผู้คนนับพัน',
    descriptionZh: '佛教最神圣的节日，纪念佛祖诞生、悟道和涅槃。',
    venue: 'Wat Phra Si Sanphet, Ayutthaya',
    city: 'Ayutthaya',
    eventDate: nextOccurrence(4, 22),
    endDate: null,
    ticketUrl: null,
    priceMin: null,
    category: 'cultural' as const,
    wikiArticle: 'Vesak',
  },
  {
    titleEn: 'Ayutthaya Floating Market',
    titleTh: 'ตลาดน้ำอยุธยา',
    titleZh: '大城水上市场',
    descriptionEn: 'A lively riverside market with local food, handicrafts, and traditional boats. Open weekends throughout the year.',
    descriptionTh: 'ตลาดริมน้ำที่คึกคักมีอาหารท้องถิ่น งานหัตถกรรม และเรือประเพณี เปิดทุกสุดสัปดาห์ตลอดปี',
    descriptionZh: '充满活力的河边集市，售卖当地美食、手工艺品，传统船只穿梭其间。全年周末开放。',
    venue: 'Ayutthaya Floating Market',
    city: 'Ayutthaya',
    eventDate: nextOccurrence(5, 7),
    endDate: null,
    ticketUrl: null,
    priceMin: null,
    category: 'market' as const,
    wikiArticle: 'Floating_market_(Thailand)',
  },
  {
    titleEn: 'Royal Ploughing Ceremony',
    titleTh: 'พระราชพิธีพืชมงคลจรดพระนังคัลแรกนาขวัญ',
    titleZh: '皇家犁田仪式',
    descriptionEn: 'Ancient Brahmin ceremony marking the official start of the rice-growing season. Held at Sanam Luang, Bangkok, with auspicious ox-led ploughing watched by thousands.',
    descriptionTh: 'พิธีพราหมณ์โบราณเพื่อเริ่มต้นฤดูปลูกข้าว จัดที่สนามหลวง กรุงเทพฯ',
    descriptionZh: '标志泰国稻米种植季节正式开始的古老婆罗门仪式，在曼谷王家广场举行。',
    venue: 'Sanam Luang, Bangkok',
    city: 'Bangkok',
    eventDate: nextOccurrence(4, 9),
    endDate: null,
    ticketUrl: 'https://tourismthailand.org',
    priceMin: null,
    category: 'cultural' as const,
    wikiArticle: 'Royal_Ploughing_Ceremony',
  },
  {
    titleEn: 'Phi Ta Khon (Ghost Festival)',
    titleTh: 'เทศกาลผีตาโขน',
    titleZh: '鬼面节',
    descriptionEn: 'Colourful masked procession festival in Dan Sai, Loei. Participants dress as spirits in vibrant carved-wood masks. One of the most photogenic festivals in Southeast Asia.',
    descriptionTh: 'เทศกาลแห่งวิญญาณสีสันสดใสที่ด่านซ้าย จังหวัดเลย ผู้ร่วมงานแต่งกายเป็นวิญญาณสวมหน้ากากไม้แกะสลัก',
    descriptionZh: '在洛伊府丹赛举行的彩色面具游行节，参与者扮成灵魂身着色彩缤纷的木雕面具。',
    venue: 'Dan Sai, Loei Province',
    city: 'Loei',
    eventDate: nextOccurrence(5, 20),
    endDate: null,
    ticketUrl: 'https://tourismthailand.org',
    priceMin: null,
    category: 'festival' as const,
    wikiArticle: 'Phi_Ta_Khon',
  },
]

// Fetch Wikipedia thumbnails for all static events in parallel (cached 24h)
async function enrichWithImages(
  defs: typeof STATIC_EVENT_DEFS,
): Promise<Omit<CuratedEvent, 'id' | 'createdAt' | 'updatedAt' | 'externalId'>[]> {
  const images = await Promise.all(
    defs.map(d =>
      fetchWikimediaImage(buildImageQuery(d.titleEn, d.category, d.city))
        .catch(() => null),
    ),
  )

  return defs.map((d, i) => ({
    titleEn: d.titleEn,
    titleTh: d.titleTh,
    titleZh: d.titleZh,
    descriptionEn: d.descriptionEn,
    descriptionTh: d.descriptionTh,
    descriptionZh: d.descriptionZh,
    venue: d.venue,
    city: d.city,
    eventDate: d.eventDate,
    endDate: d.endDate ?? null,
    imageUrl: images[i] ?? null,
    ticketUrl: d.ticketUrl ?? null,
    priceMin: d.priceMin,
    category: d.category,
    source: 'admin',
    active: true,
  }))
}

// Cache DB reads for 1 hour — events/flights refresh every 6h via cron.
const getEventsPageData = unstable_cache(
  async () => {
    const db = getDb()
    const now = new Date()
    const [events, localEvents, flights, scheduled, attractions] = await Promise.all([
      db
        .select()
        .from(cachedEvents)
        .where(gt(cachedEvents.eventDate, now))
        .orderBy(cachedEvents.eventDate)
        .limit(30),
      db
        .select()
        .from(curatedEvents)
        .where(and(gt(curatedEvents.eventDate, now), curatedEvents.active))
        .orderBy(curatedEvents.eventDate)
        .limit(60),
      db
        .select()
        .from(cachedFlights)
        .orderBy(cachedFlights.scheduledArrival)
        .limit(20),
      db
        .select()
        .from(scheduledFlights)
        .where(and(gt(scheduledFlights.scheduledArrival, now), gt(scheduledFlights.expiresAt, now)))
        .orderBy(scheduledFlights.scheduledArrival)
        .limit(50),
      db
        .select()
        .from(cachedAttractions)
        .orderBy(cachedAttractions.distanceKm)
        .limit(8),
    ])
    return { events, localEvents, flights, scheduled, attractions }
  },
  // v2: payload shape gained `attractions` — key bumped because the Next data
  // cache persists across deploys and would otherwise serve the old shape.
  ['events-page-data-v2'],
  { revalidate: 3600 },
)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'events' })
  return { title: t('title') }
}

export default async function EventsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'events' })

  let events: (typeof cachedEvents.$inferSelect)[] = []
  let localEvents: (typeof curatedEvents.$inferSelect)[] = []
  let flights: (typeof cachedFlights.$inferSelect)[] = []
  let scheduled: (typeof scheduledFlights.$inferSelect)[] = []
  let attractions: (typeof cachedAttractions.$inferSelect)[] = []
  let guestSession: { accountId: number; email: string } | null = null
  let dbAvailable = false

  try {
    guestSession = await getGuestSession()
  } catch {
    // No session
  }

  try {
    const data = await getEventsPageData()
    events = data.events
    localEvents = data.localEvents
    flights = data.flights
    scheduled = data.scheduled
    attractions = data.attractions
    dbAvailable = true
  } catch {
    // DB unavailable — use static fallback
  }

  // Fall back to static events with Wikimedia images when DB is unavailable or empty
  if (!dbAvailable || localEvents.length === 0) {
    const fallbackNow = new Date()
    const enriched = await enrichWithImages(STATIC_EVENT_DEFS)
    localEvents = enriched.map((e, i) => ({
      ...e,
      id: -(i + 1),
      createdAt: fallbackNow,
      updatedAt: fallbackNow,
      externalId: null,
    }))
  }

  return (
    <main className="min-h-[100dvh]">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="bg-charcoal relative overflow-hidden">
        {/* Lantern scatter — decorative dots */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {[
            { top: '20%', left: '8%',  size: 3, opacity: 0.25 },
            { top: '55%', left: '15%', size: 2, opacity: 0.15 },
            { top: '35%', left: '78%', size: 4, opacity: 0.20 },
            { top: '70%', left: '85%', size: 2, opacity: 0.12 },
            { top: '15%', left: '55%', size: 3, opacity: 0.18 },
            { top: '80%', left: '42%', size: 2, opacity: 0.14 },
          ].map((dot, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-gold"
              style={{ top: dot.top, left: dot.left, width: dot.size * 2, height: dot.size * 2, opacity: dot.opacity }}
            />
          ))}
        </div>

        {/* Warm radial glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 55% at 30% 60%, rgba(200,155,74,0.08) 0%, transparent 65%)' }}
        />

        <div className="relative max-w-content mx-auto px-5 pt-24 pb-10 sm:pt-28 sm:pb-14">
          <p className="eyebrow text-gold/50 mb-4 sm:mb-5">UNIT 2 · AYUTTHAYA</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-tight mb-4 text-balance max-w-2xl">
            {t('title')}
          </h1>
          <p className="font-body text-cream/45 text-base sm:text-lg max-w-xl italic leading-relaxed">
            {t('subtitle')}
          </p>
        </div>
      </section>

      <div className="pb-14 sm:pb-20 px-5">
      <div className="max-w-content mx-auto">
        <div className="py-8 sm:py-10">
        <KranokDivider />

        <EventsFlightsTabs
          events={events}
          curatedEvents={localEvents}
          flights={flights}
          scheduledFlights={scheduled}
          locale={locale as Locale}
          isLoggedIn={!!guestSession}
        />

        {/* Historical buildings & temples around the hostel (TAT-sourced) */}
        <AttractionsNearby attractions={attractions} locale={locale} />

        {/* Conversion footer — link back to booking and tours */}
        <div className="mt-12 sm:mt-16 rounded-2xl bg-charcoal px-6 sm:px-8 py-10 sm:py-12 text-center relative overflow-hidden">
          {/* Subtle temple silhouette pattern */}
          <div className="absolute bottom-0 inset-x-0 opacity-[0.04] pointer-events-none select-none">
            <svg viewBox="0 0 800 120" className="w-full h-auto" fill="currentColor" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
              <path d="M0,120 L0,80 Q20,70 40,80 Q60,90 80,80 Q100,70 120,80 Q140,90 160,80 Q180,70 200,80 Q220,90 240,80 Q260,70 280,80 Q300,90 320,80 Q340,70 360,80 Q380,90 400,80 Q420,70 440,80 Q460,90 480,80 Q500,70 520,80 Q540,90 560,80 Q580,70 600,80 Q620,90 640,80 Q660,70 680,80 Q700,90 720,80 Q740,70 760,80 Q780,90 800,80 L800,120 Z" />
              <rect x="180" y="20" width="8" height="60" />
              <rect x="170" y="30" width="28" height="50" />
              <polygon points="184,20 184,10 188,5 192,10 192,20" />
              <rect x="380" y="15" width="10" height="65" />
              <rect x="368" y="25" width="34" height="55" />
              <polygon points="384,15 384,5 390,0 396,5 396,15" />
              <rect x="600" y="22" width="8" height="58" />
              <rect x="590" y="32" width="28" height="48" />
              <polygon points="604,22 604,12 608,7 612,12 612,22" />
            </svg>
          </div>

          <p className="font-display text-3xl text-cream mb-2 relative z-10">{t('ctaBannerTitle')}</p>
          <p className="font-body text-sm text-cream/55 italic mb-7 relative z-10">{t('ctaBannerSubtitle')}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 relative z-10">
            <Link
              href="/book"
              className="btn-primary inline-block px-7 py-3 rounded-full text-sm font-body font-semibold shadow-float"
            >
              {t('ctaBook')}
            </Link>
            <Link
              href="/tours"
              className="inline-block px-7 py-3 rounded-full border border-cream/25 text-cream/80 text-sm font-body hover:border-cream/50 hover:text-cream transition-all duration-fast"
            >
              {t('ctaTours')}
            </Link>
          </div>
        </div>
      </div>
      </div>
      </div>
    </main>
  )
}

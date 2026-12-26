import zh from '../messages/zh.json'
import th from '../messages/th.json'
import en from '../messages/en.json'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { sql, eq } from 'drizzle-orm'
import * as schema from './schema'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required')
const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const db = drizzle(pool, { schema })

async function seed() {
  console.log('🌱 Seeding database...')

  // ── Rooms ──────────────────────────────────────────────────────────────────
  const [maleDorm, femaleDorm] = await db
    .insert(schema.rooms)
    .values([
      {
        code: 'male-dorm',
        gender: 'male',
        bedCount: 4,
        priceThb: 350,
        descriptionEn:
          'A clean, well-lit 4-bed male dormitory with bunk beds. Each bed has privacy curtains, personal lighting, power outlets, and a USB port. Beds are labeled A–D.',
        descriptionTh:
          'ห้องนอนรวมชายสำหรับ 4 คน สะอาด สว่าง มีเตียง 2 ชั้น แต่ละเตียงมีม่านส่วนตัว ไฟอ่านหนังสือ ปลั๊กไฟ และพอร์ต USB เตียงมีป้ายกำกับ A–D',
        descriptionZh:
          '干净明亮的男生四人宿舍，配备双层床。每张床均设有隐私帘、个人照明灯、电源插座和USB接口，床铺标有A–D。',
        amenitiesEn: ['Bunk beds (A–D)', 'Privacy curtains', 'Private bathroom', 'Air conditioning', en.home.amenities.wifi, en.home.amenities.parking, 'Personal locker', 'Reading light', 'Power + USB'],
        amenitiesTh: ['เตียง 2 ชั้น (A–D)', 'ม่านส่วนตัว', 'ห้องน้ำส่วนตัว', 'เครื่องปรับอากาศ', th.home.amenities.wifi, th.home.amenities.parking, 'ล็อกเกอร์', 'ไฟอ่านหนังสือ', 'ปลั๊ก + USB'],
        amenitiesZh: ['双层床 (A–D)', '隐私帘', '独立浴室', '空调', zh.home.amenities.wifi, zh.home.amenities.parking, '储物柜', '阅读灯', '电源 + USB'],
      },
      {
        code: 'female-dorm',
        gender: 'female',
        bedCount: 4,
        priceThb: 350,
        descriptionEn:
          'A serene 4-bed female dormitory with single beds. Each bed is separated by floor-to-ceiling privacy curtains. Features private bathroom, AC, Wi-Fi, and personal locker.',
        descriptionTh:
          'ห้องนอนรวมหญิงสำหรับ 4 คน เงียบสงบ มีเตียงเดี่ยว แต่ละเตียงคั่นด้วยม่านตั้งแต่พื้นถึงเพดาน มีห้องน้ำส่วนตัว แอร์ Wi-Fi และล็อกเกอร์',
        descriptionZh:
          '宁静的女生四人宿舍，配备单人床。每张床均以落地隐私帘分隔，设有独立浴室、空调、Wi-Fi及个人储物柜。',
        amenitiesEn: ['Single beds (A–D)', 'Floor-to-ceiling curtains', 'Private bathroom', 'Air conditioning', en.home.amenities.wifi, en.home.amenities.parking, 'Personal locker', 'Reading light', 'Power + USB'],
        amenitiesTh: ['เตียงเดี่ยว (A–D)', 'ม่านตั้งแต่พื้นถึงเพดาน', 'ห้องน้ำส่วนตัว', 'เครื่องปรับอากาศ', th.home.amenities.wifi, th.home.amenities.parking, 'ล็อกเกอร์', 'ไฟอ่านหนังสือ', 'ปลั๊ก + USB'],
        amenitiesZh: ['单人床 (A–D)', '落地帘', '独立浴室', '空调', zh.home.amenities.wifi, zh.home.amenities.parking, '储物柜', '阅读灯', '电源 + USB'],
      },
    ])
    .onConflictDoNothing()
    .returning()

  // If rooms already existed, fetch them
  const existingRooms = (maleDorm && femaleDorm)
    ? [maleDorm, femaleDorm]
    : await db.select().from(schema.rooms)
  const resolvedMale = maleDorm ?? existingRooms.find(r => r.code === 'male-dorm')!
  const resolvedFemale = femaleDorm ?? existingRooms.find(r => r.code === 'female-dorm')!

  console.log(`✓ Rooms: ${resolvedMale.code}, ${resolvedFemale.code}`)

  // ── Beds ───────────────────────────────────────────────────────────────────
  const bedLabels = ['A', 'B', 'C', 'D'] as const

  await db.insert(schema.beds).values([
    ...bedLabels.map((label) => ({ roomId: resolvedMale.id, label, status: 'active' as const })),
    ...bedLabels.map((label) => ({ roomId: resolvedFemale.id, label, status: 'active' as const })),
  ]).onConflictDoNothing()

  console.log(`✓ Beds: 4 male (A–D) + 4 female (A–D)`)

  // Provision real lockbox codes separately after physical verification.

  // ── Tours ──────────────────────────────────────────────────────────────────
  await db.insert(schema.tours).values([
    {
      slug: 'ayutthaya-temple-morning',
      titleEn: 'Ayutthaya Temple Morning Walk',
      titleTh: 'เดินชมวัดอยุธยาตอนเช้า',
      titleZh: '大城寺庙晨间漫步',
      descriptionEn:
        'A guided 3-hour morning walk to the three most iconic Ayutthaya temples: Wat Phra Si Sanphet, Wat Mahathat, and Wat Rachaburana. Sunrise light makes the ancient prangs glow. Small group (max 6). Bicycle transport between sites.',
      descriptionTh:
        'เดินชมวัดอยุธยา 3 ชั่วโมงตอนเช้า พร้อมไกด์นำทาง สู่วัดพระศรีสรรเพชญ์ วัดมหาธาตุ และวัดราชบูรณะ แสงอรุณยามเช้าทำให้ปรางค์โบราณส่องแสงระยิบ กลุ่มเล็ก (สูงสุด 6 คน) เดินทางด้วยจักรยานระหว่างวัด',
      descriptionZh:
        '导游带领下的3小时早晨步行，游览大城最具代表性的三座寺庙：帕西桑碧寺、玛哈泰寺和拉差布拉那寺。晨光下，古塔熠熠生辉。小团队（最多6人），骑行前往各景点。',
      durationMin: 180,
      priceThb: 450,
      maxPax: 6,
      includesEn: ['English-speaking guide', 'Bicycle rental', 'Temple entrance fees', 'Bottled water'],
      coverBlobKey: 'city-culture-hero.jpg',
    },
    {
      slug: 'sunset-river-cruise',
      titleEn: 'Chao Phraya Sunset River Cruise',
      titleTh: 'ล่องเรือชมพระอาทิตย์ตกที่แม่น้ำเจ้าพระยา',
      titleZh: '昭披耶河落日游船',
      descriptionEn:
        'A 2-hour evening boat ride around Ayutthaya island. Watch the golden sunset behind the ancient temple silhouettes. Includes local snacks and drinks on board. Departures at 17:00 daily.',
      descriptionTh:
        'ล่องเรือชม 2 ชั่วโมง รอบเกาะเมืองอยุธยา ชมพระอาทิตย์ตกสีทองหลังปรางค์วัดโบราณ มีขนมและเครื่องดื่มท้องถิ่นบนเรือ ออกเดินทางเวลา 17.00 น. ทุกวัน',
      descriptionZh:
        '2小时傍晚游船，环绕大城岛航行。在古老寺庙的轮廓后欣赏金色落日。船上提供当地小吃和饮品，每日17:00出发。',
      durationMin: 120,
      priceThb: 350,
      maxPax: 8,
      includesEn: ['Private long-tail boat', 'Local snacks', 'Soft drinks', 'Life jackets'],
      coverBlobKey: 'sunset-boat.jpg',
    },
    {
      slug: 'local-market-food-walk',
      titleEn: 'Local Market & Street Food Walk',
      titleTh: 'เดินตลาดสดและอาหารริมทาง',
      titleZh: '当地市场与街头美食漫步',
      descriptionEn:
        "A 2-hour morning food walk through Ayutthaya's wet market and street food stalls. Taste 8-10 local dishes, meet vendors, learn about Thai ingredients. Best done on an empty stomach.",
      descriptionTh:
        'เดินชมตลาดสดและร้านอาหารริมทาง 2 ชั่วโมงตอนเช้า ชิมอาหาร 8–10 อย่าง พบพ่อค้าแม่ค้า เรียนรู้เรื่องวัตถุดิบไทย ควรไปตอนท้องว่าง',
      descriptionZh:
        '2小时早晨美食漫步，穿越大城的生鲜市场和街头小吃摊。品尝8–10道当地菜肴，与摊贩交流，了解泰式食材。建议空腹前往。',
      durationMin: 120,
      priceThb: 280,
      maxPax: 6,
      includesEn: ['English-speaking food guide', 'All tastings (8–10 dishes)', 'Recipe card'],
      coverBlobKey: 'colors-baan-hollanda.jpg',
    },
  ]).onConflictDoUpdate({
    target: schema.tours.slug,
    set: { coverBlobKey: sql`excluded.cover_blob_key` },
  })

  // Patch any existing rows that still have null coverBlobKey
  const COVER_MAP: Record<string, string> = {
    'ayutthaya-temple-morning': 'city-culture-hero.jpg',
    'sunset-river-cruise': 'sunset-boat.jpg',
    'local-market-food-walk': 'colors-baan-hollanda.jpg',
  }
  for (const [slug, coverBlobKey] of Object.entries(COVER_MAP)) {
    await db
      .update(schema.tours)
      .set({ coverBlobKey })
      .where(eq(schema.tours.slug, slug))
  }

  console.log(`✓ Tours: 3 tours seeded`)

  // Only publish events with verified dates through the admin panel.

  // ── Admin user ─────────────────────────────────────────────────────────────
  await db.insert(schema.adminUsers).values({
    email: process.env.ADMIN_EMAIL ?? 'unittwo.ayu@gmail.com',
    role: 'owner',
  }).onConflictDoNothing()

  console.log(`✓ Admin user seeded`)
  console.log('\n🎉 Seed complete!')
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err)
  process.exitCode = 1
}).finally(() => pool.end())

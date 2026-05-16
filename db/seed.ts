import { drizzle } from 'drizzle-orm/neon-http'
import { neon } from '@neondatabase/serverless'
import { sql, eq } from 'drizzle-orm'
import * as schema from './schema'

const neonSql = neon(process.env.DATABASE_URL!)
const db = drizzle(neonSql, { schema })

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
        amenitiesEn: ['Bunk beds (A–D)', 'Privacy curtains', 'Private bathroom', 'Air conditioning', 'Wi-Fi', 'Personal locker', 'Reading light', 'Power + USB'],
        amenitiesTh: ['เตียง 2 ชั้น (A–D)', 'ม่านส่วนตัว', 'ห้องน้ำส่วนตัว', 'เครื่องปรับอากาศ', 'Wi-Fi', 'ล็อกเกอร์', 'ไฟอ่านหนังสือ', 'ปลั๊ก + USB'],
        amenitiesZh: ['双层床 (A–D)', '隐私帘', '独立浴室', '空调', 'Wi-Fi', '储物柜', '阅读灯', '电源 + USB'],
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
        amenitiesEn: ['Single beds (A–D)', 'Floor-to-ceiling curtains', 'Private bathroom', 'Air conditioning', 'Wi-Fi', 'Personal locker', 'Reading light', 'Power + USB'],
        amenitiesTh: ['เตียงเดี่ยว (A–D)', 'ม่านตั้งแต่พื้นถึงเพดาน', 'ห้องน้ำส่วนตัว', 'เครื่องปรับอากาศ', 'Wi-Fi', 'ล็อกเกอร์', 'ไฟอ่านหนังสือ', 'ปลั๊ก + USB'],
        amenitiesZh: ['单人床 (A–D)', '落地帘', '独立浴室', '空调', 'Wi-Fi', '储物柜', '阅读灯', '电源 + USB'],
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

  // ── Lockbox codes (rotating pool: 3 codes per bed) ─────────────────────────
  const allBeds = await db.select().from(schema.beds)
  const lockboxEntries = allBeds.flatMap((bed) => [
    { bedId: bed.id, code: `${bed.id}001` },
    { bedId: bed.id, code: `${bed.id}002` },
    { bedId: bed.id, code: `${bed.id}003` },
  ])

  await db.insert(schema.lockboxCodes).values(lockboxEntries).onConflictDoNothing()
  console.log(`✓ Lockbox codes: ${lockboxEntries.length} codes for ${allBeds.length} beds`)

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

  // ── Curated Thai Events ────────────────────────────────────────────────────
  // Recurring Thai festivals and events that locals and visitors attend.
  // Dates auto-advance to the next occurrence.

  function nextOccurrence(month: number, day: number): Date {
    const now = new Date()
    const year = now.getUTCFullYear()
    const candidate = new Date(Date.UTC(year, month, day, 10, 0, 0))
    return candidate > now ? candidate : new Date(Date.UTC(year + 1, month, day, 10, 0, 0))
  }

  await db.insert(schema.curatedEvents).values([
    {
      titleEn: 'Songkran Festival (Thai New Year)',
      titleTh: 'เทศกาลสงกรานต์ (ปีใหม่ไทย)',
      titleZh: '宋干节（泰国新年）',
      descriptionEn: "Thailand's most celebrated festival. Water fights, sand chedis, and Buddhist merit-making ceremonies. Ayutthaya's celebrations are among the most authentic in the country.",
      descriptionTh: 'เทศกาลที่ยิ่งใหญ่ที่สุดของไทย มีการเล่นน้ำ ก่อเจดีย์ทราย และพิธีกรรมทางพุทธศาสนา การฉลองที่อยุธยาถือเป็นหนึ่งในที่ที่มีความเป็นประเพณีมากที่สุดในประเทศ',
      descriptionZh: '泰国最隆重的节日，包括泼水、堆沙制佛塔和佛教祈福仪式。大城的庆祝活动是全国最具传统特色的之一。',
      venue: 'Ayutthaya Historical Park',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(3, 13),  // April 13 (month index 3)
      endDate: nextOccurrence(3, 15),
      ticketUrl: 'https://tourismthailand.org',
      category: 'festival',
      source: 'admin',
    },
    {
      titleEn: 'Loi Krathong — Festival of Lights',
      titleTh: 'เทศกาลลอยกระทง',
      titleZh: '水灯节',
      descriptionEn: 'Lanterns fill the night sky as locals float krathong (lotus-shaped boats) down the Chao Phraya River to honour the water spirit. One of the most magical nights in Thailand.',
      descriptionTh: 'โคมไฟเต็มท้องฟ้ายามค่ำ ชาวบ้านลอยกระทงตามแม่น้ำเจ้าพระยาเพื่อสักการะพระแม่คงคา คืนที่มหัศจรรย์ที่สุดคืนหนึ่งในไทย',
      descriptionZh: '人们在昭披耶河上漂放莲花形水灯，向水神致敬，夜空中灯笼飞舞，是泰国最神奇的夜晚之一。',
      venue: 'Ayutthaya Historical Park & Chao Phraya Riverside',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(10, 5),  // ~November full moon
      ticketUrl: 'https://tourismthailand.org',
      category: 'festival',
      source: 'admin',
    },
    {
      titleEn: 'Ayutthaya World Heritage Fair',
      titleTh: 'งานมรดกโลกอยุธยา',
      titleZh: '大城世界遗产博览会',
      descriptionEn: 'Annual cultural fair celebrating the UNESCO World Heritage listing. Sound & light shows on the ancient temples, traditional performances, handicraft markets, and Thai cuisine.',
      descriptionTh: 'งานวัฒนธรรมประจำปีเฉลิมฉลองมรดกโลก UNESCO มีการแสดงแสงเสียงที่โบราณสถาน การแสดงศิลปะพื้นบ้าน ตลาดงานฝีมือ และอาหารไทย',
      descriptionZh: '一年一度的文化盛会，庆祝大城被列为联合国教科文组织世界遗产。古迹声光表演、传统表演、手工艺市集和泰国美食。',
      venue: 'Ayutthaya Historical Park',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(11, 16),  // ~December
      endDate: nextOccurrence(11, 26),
      ticketUrl: 'https://tourismthailand.org',
      category: 'cultural',
      source: 'admin',
    },
    {
      titleEn: 'Makha Bucha Day',
      titleTh: 'วันมาฆบูชา',
      titleZh: '万佛节',
      descriptionEn: 'One of the most important Buddhist holidays. Candlelight processions (wien tian) circle the temples after dark. The atmosphere at Wat Rachaburana and Wat Phra Si Sanphet is deeply moving.',
      descriptionTh: 'หนึ่งในวันสำคัญทางพุทธศาสนา มีการเวียนเทียนรอบวิหารยามค่ำ บรรยากาศที่วัดราชบูรณะและวัดพระศรีสรรเพชญ์นั้นน่าประทับใจอย่างยิ่ง',
      descriptionZh: '最重要的佛教节日之一，夜晚在寺庙周围举行烛光绕行仪式（绕佛塔行走）。拉差布拉那寺和帕西桑碧寺的氛围令人动容。',
      venue: 'Wat Rachaburana, Ayutthaya',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(1, 12),  // ~February full moon
      category: 'cultural',
      source: 'admin',
    },
    {
      titleEn: 'Visakha Bucha Day',
      titleTh: 'วันวิสาขบูชา',
      titleZh: '卫塞节',
      descriptionEn: "The holiest day in Buddhism — marking the Buddha's birth, enlightenment, and passing. Candlelight processions at Ayutthaya's temples draw thousands of worshippers.",
      descriptionTh: 'วันที่ศักดิ์สิทธิ์ที่สุดในพุทธศาสนา เป็นวันประสูติ ตรัสรู้ และปรินิพพานของพระพุทธเจ้า การเวียนเทียนที่วัดในอยุธยาดึงดูดผู้คนนับพัน',
      descriptionZh: '佛教最神圣的节日，纪念佛祖诞生、悟道和涅槃。大城寺庙的烛光绕行吸引数千名信众参与。',
      venue: 'Wat Phra Si Sanphet, Ayutthaya',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(4, 22),  // ~May full moon
      category: 'cultural',
      source: 'admin',
    },
    {
      titleEn: 'Asalha Bucha Day',
      titleTh: 'วันอาสาฬหบูชา',
      titleZh: '三宝节',
      descriptionEn: "Commemorates the Buddha's first sermon. Candlelight ceremonies, temple fairs, and the start of Buddhist Lent (Khao Phansa). Monks in saffron robes fill Ayutthaya's streets.",
      descriptionTh: 'ระลึกถึงการแสดงธรรมครั้งแรกของพระพุทธเจ้า มีพิธีเวียนเทียน งานวัด และเป็นจุดเริ่มต้นของพรรษา พระสงฆ์ในจีวรสีเหลืองเต็มถนนในอยุธยา',
      descriptionZh: '纪念佛陀第一次布道，举行烛光仪式和寺庙集市，标志着佛教斋戒期（结夏安居）的开始。大城街道上僧侣云集。',
      venue: 'Wat Mahathat, Ayutthaya',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(6, 10),  // ~July full moon
      category: 'cultural',
      source: 'admin',
    },
    {
      titleEn: 'Royal Ploughing Ceremony',
      titleTh: 'พระราชพิธีพืชมงคล',
      titleZh: '御耕节',
      descriptionEn: 'An ancient Brahmin ceremony at Sanam Luang, Bangkok, officiated by the Royal Household. Sacred oxen predict the harvest; blessed rice seeds are distributed to farmers across Thailand.',
      descriptionTh: 'พิธีโบราณตามแบบพราหมณ์ที่สนามหลวง กรุงเทพฯ ดำเนินการโดยราชสำนัก วัวศักดิ์สิทธิ์พยากรณ์ผลผลิต และแจกเมล็ดพันธุ์ข้าวมงคลให้เกษตรกรทั่วประเทศ',
      descriptionZh: '在曼谷皇家田广场举行的古老婆罗门仪式，由王室主持。神牛预测丰收，祝福的水稻种子分发给全国农民。',
      venue: 'Sanam Luang, Bangkok',
      city: 'Bangkok',
      eventDate: nextOccurrence(4, 9),   // ~May
      ticketUrl: 'https://tourismthailand.org',
      category: 'cultural',
      source: 'admin',
    },
    {
      titleEn: 'Chatuchak Weekend Market',
      titleTh: 'ตลาดนัดจตุจักร',
      titleZh: '恰图恰周末市场',
      descriptionEn: "The world's largest weekend market. 15,000+ stalls selling everything from vintage clothes and houseplants to street food and live animals. A must-do for every Bangkok visitor.",
      descriptionTh: 'ตลาดนัดสุดสัปดาห์ที่ใหญ่ที่สุดในโลก มีมากกว่า 15,000 แผง ขายทุกอย่างตั้งแต่เสื้อผ้าวินเทจ ต้นไม้ อาหารริมทาง ไปจนถึงสัตว์เลี้ยง',
      descriptionZh: '全球最大的周末集市，超过15,000个摊位，出售从复古服装、绿植到街头美食和宠物的各种商品，是每个曼谷游客的必游之地。',
      venue: 'Chatuchak, Bangkok',
      city: 'Bangkok',
      eventDate: nextOccurrence(3, 18),  // Next Saturday
      ticketUrl: 'https://www.chatuchakmarket.org',
      category: 'market',
      source: 'admin',
    },
    {
      titleEn: 'Ayutthaya Floating Market',
      titleTh: 'ตลาดน้ำอยุธยา',
      titleZh: '大城水上市场',
      descriptionEn: 'Traditional floating market on the river near the historical park. Browse fresh produce, local snacks, handmade crafts, and cultural performances from wooden boats.',
      descriptionTh: 'ตลาดน้ำแบบดั้งเดิมบนแม่น้ำใกล้อุทยานประวัติศาสตร์ มีผักผลไม้สด อาหารท้องถิ่น งานฝีมือ และการแสดงวัฒนธรรมบนเรือไม้',
      descriptionZh: '历史公园附近河上的传统水上市场，可从木船上选购新鲜农产品、当地小吃、手工艺品并欣赏文化表演。',
      venue: 'Ayutthaya Historical Park Riverside',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(3, 19),  // Most Saturdays
      ticketUrl: 'https://tourismthailand.org',
      category: 'market',
      source: 'admin',
    },
    {
      titleEn: 'Rajadamnern Muay Thai',
      titleTh: 'มวยไทยที่ราชดำเนิน',
      titleZh: '拉差达姆侬泰拳赛',
      descriptionEn: 'Live Muay Thai bouts at the legendary Rajadamnern Stadium in Bangkok — the most prestigious ring in Thailand, open since 1945. Fights on Tuesday, Friday, and Sunday evenings.',
      descriptionTh: 'มวยไทยสดที่สนามมวยราชดำเนินในกรุงเทพฯ สนามมวยที่มีเกียรติสูงสุดในประเทศไทย เปิดมาตั้งแต่ พ.ศ. 2488 แข่งขันในวันอังคาร ศุกร์ และอาทิตย์ตอนเย็น',
      descriptionZh: '在曼谷传奇的拉差达姆侬拳击场举行的现场泰拳比赛——自1945年开放以来，一直是泰国最负盛名的擂台，每周二、五、日晚上举办赛事。',
      venue: 'Rajadamnern Stadium, Bangkok',
      city: 'Bangkok',
      eventDate: nextOccurrence(3, 22),  // Next Tuesday
      ticketUrl: 'https://www.rajadamnern.com',
      priceMin: 1000,
      category: 'sports',
      source: 'admin',
    },
    {
      titleEn: 'Bang Sai Arts & Crafts Fair',
      titleTh: 'งานศิลปาชีพบางไทร',
      titleZh: '邦赛工艺博览会',
      descriptionEn: 'Annual royal-sponsored crafts fair showcasing traditional Thai artisanship — silk weaving, ceramics, lacquerware, and woodcarving — at the Bang Sai Arts & Crafts Centre near Ayutthaya.',
      descriptionTh: 'งานฝีมือพระราชทานประจำปี แสดงงานช่างฝีมือไทยดั้งเดิม เช่น การทอผ้าไหม เครื่องปั้นดินเผา เครื่องลายคราม และการแกะสลักไม้ ที่ศูนย์ศิลปาชีพบางไทร ใกล้อยุธยา',
      descriptionZh: '一年一度的皇家赞助手工艺博览会，展示传统泰国工艺——丝织、陶瓷、漆器和木雕——在大城附近的邦赛工艺中心举办。',
      venue: 'Bang Sai Arts & Crafts Centre, Bang Pa-In',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(11, 1),  // ~December
      ticketUrl: 'https://tourismthailand.org',
      category: 'market',
      source: 'admin',
    },
    {
      titleEn: 'Krung Si River Festival',
      titleTh: 'เทศกาลกรุงศรีริมน้ำ',
      titleZh: '大城河岸节',
      descriptionEn: 'Annual riverside festival in Ayutthaya during Loi Krathong season. Live music, cultural performances, traditional food market, and a spectacular fireworks display over the ancient ruins.',
      descriptionTh: 'เทศกาลริมน้ำประจำปีในอยุธยาช่วงเทศกาลลอยกระทง มีดนตรีสด การแสดงวัฒนธรรม ตลาดอาหารพื้นเมือง และพลุไฟตระการตาเหนือโบราณสถาน',
      descriptionZh: '每年水灯节期间在大城举办的河岸节，有现场音乐、文化表演、传统美食市集，以及在古迹上空绽放的精彩烟火表演。',
      venue: 'Chao Phraya Riverside, Ayutthaya',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(10, 5),  // ~November, same as Loi Krathong
      ticketUrl: 'https://tourismthailand.org',
      category: 'festival',
      source: 'admin',
    },
    {
      titleEn: 'Khao San Road Night Market',
      titleTh: 'ตลาดกลางคืนถนนข้าวสาร',
      titleZh: '考山路夜市',
      descriptionEn: "Bangkok's legendary backpacker street transformed into a nightly market after 18:00. Street food, handmade jewellery, live music bars, and the unmistakable energy of Khao San.",
      descriptionTh: 'ถนนนักเดินทางในตำนานของกรุงเทพฯ กลายเป็นตลาดกลางคืนหลัง 18.00 น. มีอาหารริมทาง เครื่องประดับทำมือ บาร์ดนตรีสด และบรรยากาศที่เป็นเอกลักษณ์ของถนนข้าวสาร',
      descriptionZh: '曼谷著名背包客街道，每晚18:00后变身夜市，有街头美食、手工首饰、现场音乐酒吧，以及考山路独特的活力氛围。',
      venue: 'Khao San Road, Bangkok',
      city: 'Bangkok',
      eventDate: nextOccurrence(3, 18),  // Daily — next occurrence
      ticketUrl: null,
      category: 'market',
      source: 'admin',
    },
    {
      titleEn: 'Yi Peng Lantern Festival',
      titleTh: 'เทศกาลยี่เป็ง (ปล่อยโคมลอย)',
      titleZh: '彝鹏天灯节',
      descriptionEn: "Thousands of paper lanterns float skyward simultaneously — one of the most photogenic spectacles in Asia. Centred in Chiang Mai but celebrated throughout northern Thailand. A 1-2 hour train from Bangkok.",
      descriptionTh: 'โคมกระดาษนับพันลอยขึ้นสู่ท้องฟ้าพร้อมกัน เป็นหนึ่งในภาพที่สวยงามที่สุดในเอเชีย ศูนย์กลางอยู่ที่เชียงใหม่ แต่เฉลิมฉลองทั่วภาคเหนือ',
      descriptionZh: '数千只纸灯笼同时升空，是亚洲最具观赏性的奇景之一，以清迈为中心，泰北各地均有庆典。',
      venue: 'Chiang Mai City',
      city: 'Chiang Mai',
      eventDate: nextOccurrence(10, 5),  // ~November full moon, same as Loi Krathong
      ticketUrl: 'https://tourismthailand.org',
      category: 'festival',
      source: 'admin',
    },
    {
      titleEn: 'Ayutthaya Elephant Palace Festival',
      titleTh: 'งานช้างอยุธยา',
      titleZh: '大城象宫节',
      descriptionEn: 'Ceremonial elephant parade through the historical park — elephants adorned in traditional royal regalia recreate the ancient Siamese military processions. A rare and spectacular event.',
      descriptionTh: 'ขบวนช้างผ่านอุทยานประวัติศาสตร์ ช้างสวมเครื่องทรงราชพิธีแบบดั้งเดิม ฟื้นฟูขบวนทหารสยามในอดีต เป็นงานที่หายากและน่าตื่นตาตื่นใจ',
      descriptionZh: '大象身着传统王室盛装穿越历史公园，重现古代暹罗军队游行，场面宏大而罕见。',
      venue: 'Ayutthaya Historical Park',
      city: 'Ayutthaya',
      eventDate: nextOccurrence(3, 13),  // Around Songkran
      ticketUrl: 'https://tourismthailand.org',
      priceMin: 200,
      category: 'cultural',
      source: 'admin',
    },
  ]).onConflictDoNothing()

  console.log(`✓ Curated Thai events: 15 events seeded`)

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
  process.exit(1)
})

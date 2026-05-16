export type PlaceCategory =
  | 'temple'
  | 'historical'
  | 'market'
  | 'food'
  | 'cafe'
  | 'viewpoint'
  | 'experience'

export interface Place {
  id: string
  category: PlaceCategory
  nameEn: string
  nameTh: string
  nameZh: string
  blurbEn: string
  blurbTh: string
  blurbZh: string
  lat: number
  lng: number
  walkMinsFromHostel: number
  bikeMinsFromHostel: number
  visitMins: number
  openHours?: string
  entryFeeThb?: number
  photo: string          // fallback static path — used when Google photo not yet cached
  photoAlt: string
  tip?: { en: string; th: string; zh: string }
}

export const PLACES: Place[] = [
  {
    id: 'wat-mahathat',
    category: 'temple',
    nameEn: 'Wat Mahathat',
    nameTh: 'วัดมหาธาตุ',
    nameZh: '玛哈泰寺',
    blurbEn:
      'Home to the famous Buddha head entwined in the roots of a sacred fig tree — the most-photographed image in Ayutthaya. Walk around the ruined prang and sandstone chedis.',
    blurbTh:
      'ที่ตั้งของพระพุทธรูปอันโด่งดังที่ถูกรากต้นโพธิ์โอบล้อม จุดถ่ายภาพที่เป็นสัญลักษณ์ของอยุธยา',
    blurbZh:
      '大城最具代表性的景点——一座被神圣榕树根系包裹的佛头，被誉为泰国最具标志性的照片。',
    lat: 14.3558,
    lng: 100.5684,
    walkMinsFromHostel: 18,
    bikeMinsFromHostel: 7,
    visitMins: 45,
    openHours: 'Daily 08:00–18:00',
    entryFeeThb: 50,
    photo: '/photos/tours/city-culture-tree.jpg',
    photoAlt: 'Buddha head entwined in sacred fig tree roots at Wat Mahathat',
    tip: {
      en: 'Arrive before 09:00 to beat the crowds and photograph the Buddha head in soft morning light.',
      th: 'มาก่อน 09:00 เพื่อหลีกเลี่ยงนักท่องเที่ยวและถ่ายภาพในแสงยามเช้าที่นุ่มนวล',
      zh: '建议09:00前到达，避开人群，在柔和的晨光中拍摄佛头。',
    },
  },
  {
    id: 'wat-ratchaburana',
    category: 'temple',
    nameEn: 'Wat Ratchaburana',
    nameTh: 'วัดราชบูรณะ',
    nameZh: '拉差布拉纳寺',
    blurbEn:
      'A towering Khmer-style prang with a carved archway and underground crypt. Located directly opposite Wat Mahathat — easy to combine.',
    blurbTh:
      'ปรางค์ขอมทรงสูงพร้อมซุ้มประตูแกะสลักและห้องใต้ดิน ตั้งตรงข้ามกับวัดมหาธาตุ',
    blurbZh:
      '高耸的高棉式塔庙，有精美的门廊和地下墓穴，与玛哈泰寺隔路相望，可一并游览。',
    lat: 14.3565,
    lng: 100.5689,
    walkMinsFromHostel: 20,
    bikeMinsFromHostel: 8,
    visitMins: 30,
    openHours: 'Daily 08:00–18:00',
    entryFeeThb: 50,
    photo: '/photos/tours/city-culture-arch.jpg',
    photoAlt: 'Group posing inside Wat Ratchaburana archway with prang behind',
  },
  {
    id: 'wat-phra-si-sanphet',
    category: 'temple',
    nameEn: 'Wat Phra Si Sanphet',
    nameTh: 'วัดพระศรีสรรเพชญ์',
    nameZh: '帕西桑碧寺',
    blurbEn:
      'Three iconic white-washed chedis standing in a row on the former Royal Palace grounds — the defining skyline of ancient Ayutthaya.',
    blurbTh:
      'เจดีย์สีขาวสามองค์เรียงรายบนบริเวณพระราชวังเดิม เส้นขอบฟ้าอันเป็นสัญลักษณ์ของอยุธยา',
    blurbZh:
      '三座标志性的白色切迪塔并排矗立在旧王宫遗址上，构成古大城的经典天际线。',
    lat: 14.3576,
    lng: 100.5618,
    walkMinsFromHostel: 25,
    bikeMinsFromHostel: 9,
    visitMins: 40,
    openHours: 'Daily 08:00–18:00',
    entryFeeThb: 50,
    photo: '/photos/tours/city-culture-hero.jpg',
    photoAlt: 'Three white chedis at Wat Phra Si Sanphet against blue sky',
  },
  {
    id: 'roti-sai-mai',
    category: 'food',
    nameEn: 'Roti Sai Mai Street',
    nameTh: 'ถนนโรตีสายไหม',
    nameZh: '棉花糖卷饼街',
    blurbEn:
      'Ayutthaya\'s most beloved street snack: palm-sugar strands wrapped in a soft roti crepe. Vendors line the road near Wat Phanan Choeng — grab a bag for 20 THB.',
    blurbTh:
      'ขนมขึ้นชื่อของอยุธยา น้ำตาลมะพร้าวปั่นเส้นห่อในโรตีนุ่ม แผงขายเรียงรายใกล้วัดพนัญเชิง',
    blurbZh:
      '大城最受喜爱的街头小吃：椰糖棉花丝包裹在柔软的薄饼里，在帕南稠寺附近一带购买，仅需20铢。',
    lat: 14.3467,
    lng: 100.5598,
    walkMinsFromHostel: 35,
    bikeMinsFromHostel: 12,
    visitMins: 20,
    photo: '/photos/places/roti-sai-mai.webp',
    photoAlt: 'Vendor wrapping colourful palm-sugar strands in roti crepe',
  },
  {
    id: 'wihan-phra-mongkhon-bophit',
    category: 'temple',
    nameEn: 'Wihan Phra Mongkhon Bophit',
    nameTh: 'วิหารพระมงคลบพิตร',
    nameZh: '蒙坤宝碧神殿',
    blurbEn:
      'One of the largest bronze Buddha images in Thailand, housed in a restored white mondop beside Wat Phra Si Sanphet. Serene and under-visited.',
    blurbTh:
      'หนึ่งในพระพุทธรูปสำริดขนาดใหญ่ที่สุดของไทย ประดิษฐานในมณฑปสีขาวข้างวัดพระศรีสรรเพชญ์',
    blurbZh:
      '泰国最大的铜制佛像之一，供奉在帕西桑碧寺旁的白色曼陀罗建筑中，清幽宁静，游客不多。',
    lat: 14.3574,
    lng: 100.5612,
    walkMinsFromHostel: 26,
    bikeMinsFromHostel: 10,
    visitMins: 25,
    openHours: 'Daily 08:00–17:30',
    entryFeeThb: 0,
    photo: '/photos/tours/city-culture-monks.jpg',
    photoAlt: 'Guests with Buddhist monks at Wihan Phra Mongkhon Bophit temple',
  },
  {
    id: 'wat-lokayasutharam',
    category: 'temple',
    nameEn: 'Wat Lokaya Sutharam',
    nameTh: 'วัดโลกยสุธาราม',
    nameZh: '洛迦苏达拉姆寺',
    blurbEn:
      "Thailand's magnificent 42-metre reclining Buddha, lying in the open air surrounded by temple ruins. Serene and completely photogenic at golden hour.",
    blurbTh:
      'พระพุทธไสยาสน์กลางแจ้งยาว 42 เมตร ล้อมรอบด้วยซากปรักหักพังของวัด งดงามยิ่งในยามอาทิตย์สีทอง',
    blurbZh:
      '42米长的卧佛在露天遗迹中静卧，在金色时刻光线下格外壮观。',
    lat: 14.3535,
    lng: 100.5563,
    walkMinsFromHostel: 28,
    bikeMinsFromHostel: 11,
    visitMins: 30,
    openHours: 'Daily (open air)',
    entryFeeThb: 0,
    photo: '/photos/places/wat-lokayasutharam.webp',
    photoAlt: '42-metre reclining Buddha at Wat Lokaya Sutharam in open air',
    tip: {
      en: 'Visit at sunset — the last hour of light turns the reclining Buddha deep gold.',
      th: 'มาชมตอนพระอาทิตย์ตกดิน ชั่วโมงสุดท้ายของแสงจะทำให้พระพุทธรูปเป็นสีทองอร่าม',
      zh: '建议傍晚参观，最后一小时的光线会将卧佛染成深金色。',
    },
  },
  {
    id: 'pom-phet',
    category: 'historical',
    nameEn: 'Pom Phet Fortress',
    nameTh: 'ป้อมเพชร',
    nameZh: '沛宝城堡',
    blurbEn:
      'One of the original sixteen fortresses on the city wall, where the Pasak and Chao Phraya rivers meet. Walk along the battlements for sweeping river views.',
    blurbTh:
      'หนึ่งในป้อมปราการ 16 แห่งของกำแพงเมือง ณ จุดบรรจบของแม่น้ำป่าสักและเจ้าพระยา',
    blurbZh:
      '古城墙上十六座城堡之一，坐落于帕萨河与昭披耶河交汇处，可沿城垛欣赏宽阔河景。',
    lat: 14.3510,
    lng: 100.5745,
    walkMinsFromHostel: 32,
    bikeMinsFromHostel: 13,
    visitMins: 25,
    openHours: 'Daily (open air)',
    entryFeeThb: 0,
    photo: '/photos/places/pom-phet.webp',
    photoAlt: 'Pom Phet brick fortress at the confluence of Ayutthaya\'s rivers',
  },
  {
    id: 'bang-lan-night-market',
    category: 'market',
    nameEn: 'Bang Lan Night Market',
    nameTh: 'ตลาดนัดกลางคืนบางหลวง',
    nameZh: '邦兰夜市',
    blurbEn:
      'The liveliest night market in Ayutthaya — grilled seafood, mango sticky rice, Thai desserts, local crafts. Opens around 17:00, best after 18:30.',
    blurbTh:
      'ตลาดนัดกลางคืนที่มีชีวิตชีวาที่สุดในอยุธยา อาหารทะเลย่าง ข้าวเหนียวมะม่วง และของที่ระลึก',
    blurbZh:
      '大城最热闹的夜市——烤海鲜、芒果糯米饭、泰式甜点和本地手工艺品。约17:00开放，18:30后最热闹。',
    lat: 14.3612,
    lng: 100.5660,
    walkMinsFromHostel: 15,
    bikeMinsFromHostel: 6,
    visitMins: 60,
    openHours: 'Wed–Sun 17:00–22:00',
    entryFeeThb: 0,
    photo: '/photos/places/bang-lan-night-market.webp',
    photoAlt: 'Colourful night market stalls at Bang Lan with lantern lighting',
  },
  {
    id: 'wat-chaiwatthanaram',
    category: 'temple',
    nameEn: 'Wat Chaiwatthanaram',
    nameTh: 'วัดไชยวัฒนาราม',
    nameZh: '猜瓦塔那拉姆寺',
    blurbEn:
      'A dramatic Khmer-style complex on the Chao Phraya riverbank — the most photogenic temple in Ayutthaya, especially at sunset when the prang turns deep amber.',
    blurbTh:
      'วัดแบบขอมริมแม่น้ำเจ้าพระยา สวยงามที่สุดในยามอาทิตย์ตก ปรางค์จะเปล่งแสงสีทองเข้ม',
    blurbZh:
      '坐落在昭披耶河畔的高棉风格建筑群，日落时塔庙泛出深琥珀色，是大城最上镜的寺庙。',
    lat: 14.3400,
    lng: 100.5506,
    walkMinsFromHostel: 40,
    bikeMinsFromHostel: 16,
    visitMins: 50,
    openHours: 'Daily 08:00–18:00',
    entryFeeThb: 50,
    photo: '/photos/places/wat-chaiwatthanaram.webp',
    photoAlt: 'Wat Chaiwatthanaram Khmer prang complex at sunset reflected in water',
    tip: {
      en: 'Time your visit for 30 minutes before sunset — the light is extraordinary and crowds thin out.',
      th: 'ไปก่อนพระอาทิตย์ตก 30 นาที แสงสวยมากและนักท่องเที่ยวน้อยลง',
      zh: '建议日落前30分钟到达，光线绝美，人也少了很多。',
    },
  },
  {
    id: 'hua-ro-market',
    category: 'market',
    nameEn: 'Hua Ro Market',
    nameTh: 'ตลาดหัวรอ',
    nameZh: '华罗市场',
    blurbEn:
      'A local wet and dry market that comes alive in the early morning and evening. Honest prices, minimal tourists, authentic Thai-Chinese community feel.',
    blurbTh:
      'ตลาดท้องถิ่นที่คึกคักในยามเช้าตรู่และค่ำ ราคาปกติ นักท่องเที่ยวน้อย',
    blurbZh:
      '当地菜场，早晨和傍晚最热闹，价格实惠，游客极少，充满真实的泰华社区生活气息。',
    lat: 14.3630,
    lng: 100.5710,
    walkMinsFromHostel: 12,
    bikeMinsFromHostel: 5,
    visitMins: 30,
    openHours: 'Daily 06:00–20:00',
    entryFeeThb: 0,
    photo: '/photos/places/hua-ro-market.webp',
    photoAlt: 'Early morning vendors at Hua Ro local market in Ayutthaya',
  },
  {
    id: 'wat-yai-chai-mongkhon',
    category: 'temple',
    nameEn: 'Wat Yai Chai Mongkhon',
    nameTh: 'วัดใหญ่ชัยมงคล',
    nameZh: '大柴蒙空寺',
    blurbEn:
      'A giant stupa and reclining Buddha surrounded by dozens of meditating Buddha statues draped in orange robes — an atmospheric, often-overlooked gem.',
    blurbTh:
      'เจดีย์ขนาดใหญ่และพระพุทธไสยาสน์ล้อมรอบด้วยพระพุทธรูปนับสิบองค์คลุมผ้าส้ม',
    blurbZh:
      '巨大的佛塔和卧佛被数十座披着橙色袈裟的冥想佛像环绕，氛围神圣而宁静，常被游客忽视。',
    lat: 14.3430,
    lng: 100.5790,
    walkMinsFromHostel: 45,
    bikeMinsFromHostel: 18,
    visitMins: 40,
    openHours: 'Daily 08:00–17:00',
    entryFeeThb: 20,
    photo: '/photos/places/wat-yai-chai-mongkhon.webp',
    photoAlt: 'Row of orange-robed Buddha statues at Wat Yai Chai Mongkhon',
  },
  {
    id: 'wat-phu-khao-thong',
    category: 'viewpoint',
    nameEn: 'Wat Phu Khao Thong',
    nameTh: 'วัดภูเขาทอง',
    nameZh: '普考通寺',
    blurbEn:
      'Climb the 80 steps to the top of the "Golden Mountain" stupa for the best panoramic view of Ayutthaya\'s plains and rice fields. Open air; no entry fee.',
    blurbTh:
      'ปีน 80 ขั้นสู่ยอดเจดีย์ "ภูเขาทอง" เพื่อชมทิวทัศน์กว้างไกลของที่ราบและนาข้าวอยุธยา',
    blurbZh:
      '攀爬80级台阶登上"黄金山"佛塔顶端，俯瞰大城平原和稻田的最佳全景。露天，无门票。',
    lat: 14.3760,
    lng: 100.5547,
    walkMinsFromHostel: 35,
    bikeMinsFromHostel: 14,
    visitMins: 35,
    openHours: 'Daily (open air)',
    entryFeeThb: 0,
    photo: '/photos/places/wat-phu-khao-thong.webp',
    photoAlt: 'Panoramic view of Ayutthaya plains from the top of Wat Phu Khao Thong stupa',
    tip: {
      en: 'Bring water — the climb is short but can be hot in the midday sun.',
      th: 'นำน้ำดื่มมาด้วย การขึ้นสั้นแต่อาจร้อนมากตอนเที่ยงวัน',
      zh: '记得带水，上坡虽短，正午阳光下会比较热。',
    },
  },
  {
    id: 'ayothaya-floating-market',
    category: 'market',
    nameEn: 'Ayothaya Floating Market',
    nameTh: 'ตลาดน้ำอยุธยา',
    nameZh: '大城水上市场',
    blurbEn:
      'A waterside market along a canal with food stalls, boat rides, and handicrafts. More curated than Bangkok\'s floating markets, and far less crowded.',
    blurbTh:
      'ตลาดริมคลองมีร้านอาหาร เรือชมทิวทัศน์ และของที่ระลึก บรรยากาศดีกว่าตลาดน้ำกรุงเทพฯ',
    blurbZh:
      '沿运河的水上市场，有美食摊位、游船和手工艺品，比曼谷水上市场更精致，人也少很多。',
    lat: 14.3310,
    lng: 100.5830,
    walkMinsFromHostel: 55,
    bikeMinsFromHostel: 22,
    visitMins: 60,
    openHours: 'Daily 09:00–18:00',
    entryFeeThb: 0,
    photo: '/photos/places/ayothaya-floating-market.webp',
    photoAlt: 'Wooden canal stalls at Ayothaya Floating Market with boats on water',
  },
  {
    id: 'bang-pa-in-royal-palace',
    category: 'historical',
    nameEn: 'Bang Pa-In Royal Palace',
    nameTh: 'พระราชวังบางปะอิน',
    nameZh: '班帕因王宫',
    blurbEn:
      'A stunning eclectic palace complex — Thai, Chinese, and European pavilions on an island 20 km south of Ayutthaya. A half-day trip worth every minute.',
    blurbTh:
      'คอมเพล็กซ์พระราชวังผสมสไตล์ไทย จีน และยุโรป บนเกาะห่างจากอยุธยา 20 กม. ทริปครึ่งวัน',
    blurbZh:
      '融合泰式、中式和欧式建筑风格的精美宫殿群，位于大城以南20公里的岛屿上，值得半日探访。',
    lat: 14.2320,
    lng: 100.5747,
    walkMinsFromHostel: 999,
    bikeMinsFromHostel: 50,
    visitMins: 120,
    openHours: 'Daily 08:00–15:30 (closed Mon & Fri 12:00–13:00)',
    entryFeeThb: 100,
    photo: '/photos/places/bang-pa-in-royal-palace.webp',
    photoAlt: 'Thai-Chinese pavilion at Bang Pa-In Royal Palace reflected in lake',
    tip: {
      en: 'Rent a bike from UNIT 2 and take the riverside road — a scenic 50-minute ride through rice fields.',
      th: 'เช่าจักรยานจาก UNIT 2 แล้วใช้ถนนริมแม่น้ำ วิ่ง 50 นาทีผ่านทุ่งนาสวยงาม',
      zh: '在UNIT 2租辆自行车，沿河边小路骑行约50分钟，穿越稻田，风景如画。',
    },
  },
  {
    id: 'busaba-cafe',
    category: 'cafe',
    nameEn: 'Busaba Cafe',
    nameTh: 'บุษบาคาเฟ่',
    nameZh: 'Busaba咖啡馆',
    blurbEn:
      'A charming cafe in a restored wooden house beside a lotus pond. Known for cold brew, Thai iced tea, and homemade cakes. Great Wi-Fi for a productive morning.',
    blurbTh:
      'คาเฟ่ในบ้านไม้เก่าริมบึงบัว ขึ้นชื่อเรื่องโคลด์บรูว์ ชาไทยเย็น และเค้กโฮมเมด มีไวไฟดี',
    blurbZh:
      '一座翻新木屋旁莲花池畔的迷人咖啡馆，以冷萃咖啡、泰式冰茶和手工蛋糕著称，Wi-Fi 稳定。',
    lat: 14.3600,
    lng: 100.5650,
    walkMinsFromHostel: 14,
    bikeMinsFromHostel: 6,
    visitMins: 45,
    openHours: 'Tue–Sun 08:00–18:00',
    entryFeeThb: 0,
    photo: '/photos/places/busaba-cafe.webp',
    photoAlt: 'Wooden cafe beside lotus pond with cold brew and Thai iced tea on table',
  },
  {
    id: 'chao-sam-phraya-museum',
    category: 'historical',
    nameEn: 'Chao Sam Phraya National Museum',
    nameTh: 'พิพิธภัณฑสถานแห่งชาติ เจ้าสามพระยา',
    nameZh: '昭三帕雅国家博物馆',
    blurbEn:
      'Thailand\'s largest repository of Ayutthaya-era artefacts — gold treasure, Buddha images, royal regalia, and weapons. Essential context before visiting the ruins.',
    blurbTh:
      'แหล่งรวมโบราณวัตถุสมัยอยุธยาที่ใหญ่ที่สุดของไทย สมบัติทอง พระพุทธรูป เครื่องราชอิสริยาภรณ์',
    blurbZh:
      '泰国最大的大城时期文物宝库——黄金珍宝、佛像、皇家礼器和兵器。参观遗址前的必到之处。',
    lat: 14.3570,
    lng: 100.5670,
    walkMinsFromHostel: 18,
    bikeMinsFromHostel: 7,
    visitMins: 60,
    openHours: 'Wed–Sun 09:00–16:00',
    entryFeeThb: 150,
    photo: '/photos/places/chao-sam-phraya-museum.webp',
    photoAlt: 'Gold Ayutthaya-era Buddha crown on display at Chao Sam Phraya Museum',
  },
  {
    id: 'boat-noodles',
    category: 'food',
    nameEn: 'Boat Noodle Row',
    nameTh: 'แพหมี่เรือ',
    nameZh: '船面一条街',
    blurbEn:
      'A stretch of street stalls and floating noodle boats serving Ayutthaya-style boat noodles — rich pork or beef broth in small ceramic bowls for 15–20 THB each. Order 5–6 bowls.',
    blurbTh:
      'แผงขายและเรือขายข้าวหมี่เรือสไตล์อยุธยา น้ำซุปหมูหรือเนื้อเข้มข้น ชามละ 15–20 บาท',
    blurbZh:
      '小船面小摊聚集的街道，供应大城风格船面——浓郁猪肉或牛肉汤底，小碗装，每碗15–20铢，建议点5–6碗。',
    lat: 14.3650,
    lng: 100.5690,
    walkMinsFromHostel: 10,
    bikeMinsFromHostel: 4,
    visitMins: 30,
    openHours: 'Daily 08:00–16:00',
    entryFeeThb: 0,
    photo: '/photos/places/boat-noodles.webp',
    photoAlt: 'Small ceramic bowls of Ayutthaya boat noodles with dark broth',
  },
  {
    id: 'temple-light-up',
    category: 'experience',
    nameEn: 'Evening Temple Light-Up Walk',
    nameTh: 'เดินชมวัดยามค่ำคืน',
    nameZh: '夜间寺庙灯光游',
    blurbEn:
      'After dark, several temples are illuminated in gold and white light. Cycle to Wat Mahathat, Wat Ratchaburana, and Wat Phra Si Sanphet for a completely different perspective on the ruins.',
    blurbTh:
      'หลังมืด วัดหลายแห่งจะสว่างไสวด้วยแสงทองและขาว ปั่นจักรยานชมวัดมหาธาตุ วัดราชบูรณะ และวัดพระศรีสรรเพชญ์',
    blurbZh:
      '天黑后，多座寺庙被金白色灯光照亮。骑车前往玛哈泰寺、拉差布拉纳寺和帕西桑碧寺，体验与白天截然不同的遗址氛围。',
    lat: 14.3558,
    lng: 100.5684,
    walkMinsFromHostel: 18,
    bikeMinsFromHostel: 7,
    visitMins: 60,
    openHours: 'Nightly ~18:30–21:00',
    entryFeeThb: 0,
    photo: '/photos/tours/sunset-temple.jpg',
    photoAlt: 'Ancient temple prang illuminated in golden light against night sky',
    tip: {
      en: 'The light show typically runs Thu–Sun. Check with the hostel for the current schedule.',
      th: 'โดยทั่วไปจัดพฤ–อา ตรวจสอบตารางกับที่พักก่อน',
      zh: '灯光秀通常在周四至周日进行，出发前向青旅确认当前时间表。',
    },
  },
]

export const PLACES_MAP = Object.fromEntries(PLACES.map((p) => [p.id, p])) as Record<string, Place>

export function getPlace(id: string): Place | undefined {
  return PLACES_MAP[id]
}

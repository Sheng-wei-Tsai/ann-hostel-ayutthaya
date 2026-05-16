export type ItineraryDuration = '3hr' | '6hr' | '1d' | '2d' | '3d'

export interface ItineraryStop {
  placeId: string
  arriveAfterMins: number
  noteEn?: string
  noteTh?: string
  noteZh?: string
}

export interface ItineraryDay {
  labelEn: string
  labelTh: string
  labelZh: string
  stops: ItineraryStop[]
}

export interface Itinerary {
  duration: ItineraryDuration
  totalMins: number
  pace: 'easy' | 'moderate' | 'packed'
  modeOfTransport: 'walk' | 'bike' | 'mixed'
  bikeRentalNote?: { en: string; th: string; zh: string }
  days: ItineraryDay[]
}

export const ITINERARIES: Record<ItineraryDuration, Itinerary> = {
  '3hr': {
    duration: '3hr',
    totalMins: 180,
    pace: 'easy',
    modeOfTransport: 'walk',
    days: [
      {
        labelEn: 'Old City Core — the must-sees on foot',
        labelTh: 'ใจกลางเมืองเก่า — ไฮไลต์เดินชม',
        labelZh: '古城核心——步行必看景点',
        stops: [
          {
            placeId: 'wat-mahathat',
            arriveAfterMins: 0,
            noteEn: 'Start here — the iconic Buddha head is most peaceful before 09:30.',
            noteTh: 'เริ่มที่นี่ — พระพักตร์ที่โด่งดังเงียบสงบที่สุดก่อน 09:30',
            noteZh: '从这里出发——标志性的佛头在9:30前最为安静。',
          },
          {
            placeId: 'wat-ratchaburana',
            arriveAfterMins: 55,
            noteEn: 'Directly opposite Wat Mahathat — cross the road and explore the prang crypt.',
            noteTh: 'ตรงข้ามวัดมหาธาตุ — ข้ามถนนเพื่อสำรวจห้องใต้ดินของปรางค์',
            noteZh: '就在玛哈泰寺对面——穿过马路探索塔庙的地下墓穴。',
          },
          {
            placeId: 'roti-sai-mai',
            arriveAfterMins: 100,
            noteEn: 'Tuk-tuk or short walk to the snack street. Grab a bag of roti sai mai for 20 THB.',
            noteTh: 'นั่งตุ๊กตุ๊กหรือเดินไปยังถนนขนม ซื้อโรตีสายไหมถุงละ 20 บาท',
            noteZh: '乘三轮车或步行前往小吃街，买一包棉花糖卷饼，20铢。',
          },
          {
            placeId: 'wat-phra-si-sanphet',
            arriveAfterMins: 135,
            noteEn: 'The three iconic chedis. Finish your itinerary with the defining skyline of ancient Siam.',
            noteTh: 'เจดีย์สามองค์อันโด่งดัง จบการเดินทางด้วยเส้นขอบฟ้าของสยามโบราณ',
            noteZh: '三座标志性佛塔。以古暹罗最具代表性的天际线收尾。',
          },
        ],
      },
    ],
  },

  '6hr': {
    duration: '6hr',
    totalMins: 360,
    pace: 'moderate',
    modeOfTransport: 'bike',
    bikeRentalNote: {
      en: 'Rent a bicycle from UNIT 2 or nearby shops (around 60 THB/day). Most roads are flat.',
      th: 'เช่าจักรยานจาก UNIT 2 หรือร้านใกล้เคียง (ประมาณ 60 บาท/วัน) ถนนส่วนใหญ่ราบเรียบ',
      zh: '在UNIT 2或附近店铺租自行车（约60铢/天），大部分路段平坦易行。',
    },
    days: [
      {
        labelEn: 'Full island loop by bicycle',
        labelTh: 'วนรอบเกาะด้วยจักรยาน',
        labelZh: '骑车环岛全程',
        stops: [
          {
            placeId: 'wat-mahathat',
            arriveAfterMins: 0,
            noteEn: 'Kick off early at the Buddha-head tree. Be here by 08:30 for golden morning light.',
            noteTh: 'เริ่มต้นที่ต้นไม้พระพักตร์ มาตอน 08:30 เพื่อแสงยามเช้าสีทอง',
            noteZh: '早起在佛头树下出发，08:30到达享受晨光。',
          },
          {
            placeId: 'wat-ratchaburana',
            arriveAfterMins: 55,
            noteEn: 'Directly opposite — easy two-in-one.',
            noteTh: 'ตรงข้ามกัน — รวมสองแห่งได้ง่าย',
            noteZh: '就在对面，轻松两址合一。',
          },
          {
            placeId: 'wat-phra-si-sanphet',
            arriveAfterMins: 95,
            noteEn: 'Cycle west to the Royal Palace grounds and the three chedis.',
            noteTh: 'ปั่นไปทางตะวันตกสู่พระราชวังเดิมและเจดีย์สาม',
            noteZh: '向西骑行至旧王宫遗址和三座佛塔。',
          },
          {
            placeId: 'wihan-phra-mongkhon-bophit',
            arriveAfterMins: 145,
            noteEn: 'Just next door — Thailand\'s largest bronze Buddha. Free entry.',
            noteTh: 'อยู่ใกล้ๆ — พระพุทธรูปสำริดใหญ่ที่สุดของไทย ไม่มีค่าเข้า',
            noteZh: '就在旁边——泰国最大铜制佛像，免费入场。',
          },
          {
            placeId: 'wat-lokayasutharam',
            arriveAfterMins: 180,
            noteEn: 'The 42-metre reclining Buddha. Perfect midday rest stop — shaded and peaceful.',
            noteTh: 'พระพุทธไสยาสน์ยาว 42 เมตร จุดพักเที่ยงวันที่สมบูรณ์แบบ ร่มรื่นและเงียบสงบ',
            noteZh: '42米卧佛，是午间休息的完美地点——有树荫，静谧宜人。',
          },
          {
            placeId: 'pom-phet',
            arriveAfterMins: 225,
            noteEn: 'Cycle to the river confluence fortress for sweeping views before the evening market.',
            noteTh: 'ปั่นจักรยานไปยังป้อมปราการที่จุดบรรจบของแม่น้ำ เพื่อชมทิวทัศน์กว้างไกล',
            noteZh: '骑行至河流交汇处的城堡，在夜市前欣赏宽阔河景。',
          },
          {
            placeId: 'bang-lan-night-market',
            arriveAfterMins: 270,
            noteEn: 'End the day at the night market — grilled seafood, mango sticky rice, cold drinks.',
            noteTh: 'ปิดท้ายวันที่ตลาดนัด อาหารทะเลย่าง ข้าวเหนียวมะม่วง เครื่องดื่มเย็น',
            noteZh: '在夜市收尾——烤海鲜、芒果糯米饭和冷饮。',
          },
        ],
      },
    ],
  },

  '1d': {
    duration: '1d',
    totalMins: 600,
    pace: 'moderate',
    modeOfTransport: 'bike',
    bikeRentalNote: {
      en: 'Rent a bicycle from UNIT 2 or nearby shops (around 60 THB/day). Most roads are flat.',
      th: 'เช่าจักรยานจาก UNIT 2 หรือร้านใกล้เคียง (ประมาณ 60 บาท/วัน)',
      zh: '在UNIT 2或附近店铺租自行车（约60铢/天）。',
    },
    days: [
      {
        labelEn: 'A full day — from ruins to riverside sunset',
        labelTh: 'หนึ่งวันเต็ม — จากซากปรักหักพังสู่พระอาทิตย์ตกริมน้ำ',
        labelZh: '完整一天——从遗址到河畔日落',
        stops: [
          {
            placeId: 'chao-sam-phraya-museum',
            arriveAfterMins: 0,
            noteEn: 'Start with the museum to understand what you\'ll see at the ruins. Opens 09:00.',
            noteTh: 'เริ่มที่พิพิธภัณฑ์เพื่อทำความเข้าใจสิ่งที่จะพบที่ซากปรัก เปิด 09:00',
            noteZh: '从博物馆开始，了解遗址背景，09:00开门。',
          },
          {
            placeId: 'wat-mahathat',
            arriveAfterMins: 75,
            noteEn: 'The Buddha-head tree. Budget at least 45 minutes to wander the site properly.',
            noteTh: 'ต้นไม้พระพักตร์ ใช้เวลาอย่างน้อย 45 นาทีเดินชมอย่างละเอียด',
            noteZh: '佛头树。留至少45分钟仔细游览。',
          },
          {
            placeId: 'wat-ratchaburana',
            arriveAfterMins: 130,
            noteEn: 'Cross the road — easy two-in-one combination.',
            noteTh: 'ข้ามถนน — รวมสองแห่งได้ง่าย',
            noteZh: '过马路，轻松两址合一。',
          },
          {
            placeId: 'boat-noodles',
            arriveAfterMins: 175,
            noteEn: 'Lunch at the boat noodle stalls. Order 5–6 small bowls for a full meal. Budget 100 THB.',
            noteTh: 'กินข้าวเที่ยงที่แผงข้าวหมี่เรือ สั่ง 5–6 ชามเล็กสำหรับมื้อเต็ม งบ 100 บาท',
            noteZh: '在船面摊位午餐，点5–6小碗管饱，预算约100铢。',
          },
          {
            placeId: 'wat-phra-si-sanphet',
            arriveAfterMins: 225,
            noteEn: 'The three chedis and the former Royal Palace grounds in the afternoon light.',
            noteTh: 'เจดีย์สามองค์และพระราชวังเดิมในแสงบ่าย',
            noteZh: '三座佛塔与旧王宫遗址，沐浴午后阳光。',
          },
          {
            placeId: 'wat-lokayasutharam',
            arriveAfterMins: 280,
            noteEn: 'The reclining Buddha. A great midday shaded stop.',
            noteTh: 'พระพุทธไสยาสน์ จุดพักร่มเงาที่ดียามเที่ยง',
            noteZh: '卧佛，午间歇息的好地方。',
          },
          {
            placeId: 'wat-chaiwatthanaram',
            arriveAfterMins: 360,
            noteEn: 'Cycle 20 minutes southwest to the most dramatic Khmer complex — time for golden hour.',
            noteTh: 'ปั่นจักรยาน 20 นาทีไปทางตะวันตกเฉียงใต้ถึงปราสาทขอมที่งดงามที่สุด ทัน "โกลเดนอาว"',
            noteZh: '骑行20分钟西南方向前往最壮观的高棉建筑群，赶上黄金时刻。',
          },
          {
            placeId: 'hua-ro-market',
            arriveAfterMins: 500,
            noteEn: 'Cycle back via Hua Ro for a cheap and authentic evening meal with locals.',
            noteTh: 'ปั่นกลับผ่านหัวรอเพื่อมื้อเย็นราคาถูกแบบชาวบ้าน',
            noteZh: '骑车途经华罗市场，与当地人共享一顿物美价廉的晚餐。',
          },
        ],
      },
    ],
  },

  '2d': {
    duration: '2d',
    totalMins: 1200,
    pace: 'moderate',
    modeOfTransport: 'mixed',
    bikeRentalNote: {
      en: 'Rent a bicycle for both days from UNIT 2 (around 60 THB/day).',
      th: 'เช่าจักรยานสองวันจาก UNIT 2 (ประมาณ 60 บาท/วัน)',
      zh: '在UNIT 2租两天自行车（约60铢/天）。',
    },
    days: [
      {
        labelEn: 'Day 1 — Old City Core & Riverside Sunset',
        labelTh: 'วันที่ 1 — เมืองเก่าและพระอาทิตย์ตกริมน้ำ',
        labelZh: '第一天——古城核心与河畔日落',
        stops: [
          {
            placeId: 'chao-sam-phraya-museum',
            arriveAfterMins: 0,
            noteEn: 'Museum first for historical context. Opens 09:00.',
            noteTh: 'พิพิธภัณฑ์ก่อน เพื่อบริบทประวัติศาสตร์ เปิด 09:00',
            noteZh: '先参观博物馆了解历史背景，09:00开门。',
          },
          {
            placeId: 'wat-mahathat',
            arriveAfterMins: 75,
            noteEn: 'The icon. Take your time here.',
            noteTh: 'ไอคอนของอยุธยา ใช้เวลาชมอย่างละเอียด',
            noteZh: '大城地标，慢慢欣赏。',
          },
          {
            placeId: 'wat-ratchaburana',
            arriveAfterMins: 130,
            noteEn: 'Directly opposite — explore the crypt.',
            noteTh: 'ตรงข้าม — สำรวจห้องใต้ดิน',
            noteZh: '正对面——探索地下墓穴。',
          },
          {
            placeId: 'boat-noodles',
            arriveAfterMins: 175,
            noteEn: 'Lunch at the noodle boats — order many small bowls.',
            noteTh: 'กินข้าวเที่ยงที่เรือหมี่ — สั่งหลายชามเล็ก',
            noteZh: '在船面小摊午餐，多点几碗小份。',
          },
          {
            placeId: 'wat-phra-si-sanphet',
            arriveAfterMins: 225,
            noteEn: 'The three chedis. The Royal Palace grounds.',
            noteTh: 'เจดีย์สามองค์ พระราชวังเดิม',
            noteZh: '三座佛塔，旧王宫遗址。',
          },
          {
            placeId: 'wihan-phra-mongkhon-bophit',
            arriveAfterMins: 280,
            noteEn: 'Just next door — free entry, giant bronze Buddha.',
            noteTh: 'อยู่ใกล้ๆ — เข้าฟรี พระพุทธรูปสำริดขนาดยักษ์',
            noteZh: '就在旁边，免费入场，巨型铜制佛像。',
          },
          {
            placeId: 'wat-chaiwatthanaram',
            arriveAfterMins: 360,
            noteEn: 'Bike southwest for the golden-hour riverbank temple. Best photo of the trip.',
            noteTh: 'ปั่นไปทางตะวันตกเฉียงใต้ วัดริมแม่น้ำในยาม "โกลเดนอาว" ภาพที่ดีที่สุดในทริป',
            noteZh: '骑行西南方向，在黄金时刻欣赏河畔寺庙。旅途中最美的照片。',
          },
          {
            placeId: 'bang-lan-night-market',
            arriveAfterMins: 480,
            noteEn: 'Evening market dinner to close day one.',
            noteTh: 'ตลาดนัดตอนเย็นเพื่อปิดท้ายวันแรก',
            noteZh: '傍晚在夜市吃晚饭，结束第一天。',
          },
        ],
      },
      {
        labelEn: 'Day 2 — Hidden gems & viewpoint',
        labelTh: 'วันที่ 2 — อัญมณีซ่อนเร้นและจุดชมวิว',
        labelZh: '第二天——隐秘宝藏与观景台',
        stops: [
          {
            placeId: 'wat-yai-chai-mongkhon',
            arriveAfterMins: 0,
            noteEn: 'The orange-robed Buddha statues are unforgettable. Opens 08:00.',
            noteTh: 'พระพุทธรูปคลุมผ้าส้ม ไม่มีวันลืม เปิด 08:00',
            noteZh: '橙色袈裟的佛像令人难忘，08:00开门。',
          },
          {
            placeId: 'ayothaya-floating-market',
            arriveAfterMins: 60,
            noteEn: 'Cycle south to the floating market for mid-morning snacks and boat rides.',
            noteTh: 'ปั่นไปทางใต้เพื่อตลาดน้ำ ของว่างและนั่งเรือตอนสาย',
            noteZh: '骑行向南前往水上市场，享用上午小食和游船体验。',
          },
          {
            placeId: 'roti-sai-mai',
            arriveAfterMins: 160,
            noteEn: 'Stop at Roti Sai Mai street on the way back for Ayutthaya\'s signature sweet.',
            noteTh: 'แวะถนนโรตีสายไหมระหว่างทางกลับ ขนมหวานประจำอยุธยา',
            noteZh: '返程途中顺路去棉花糖卷饼街，买一袋大城特产甜点。',
          },
          {
            placeId: 'wat-phu-khao-thong',
            arriveAfterMins: 215,
            noteEn: 'Climb the 80 steps for a panoramic view of the Ayutthaya plains. Worth every step.',
            noteTh: 'ปีน 80 ขั้น เพื่อชมที่ราบอยุธยาแบบพาโนรามา คุ้มค่าทุกก้าว',
            noteZh: '爬80级台阶，俯瞰大城平原全景，每一步都值得。',
          },
          {
            placeId: 'busaba-cafe',
            arriveAfterMins: 310,
            noteEn: 'Cycle back and stop at Busaba Cafe for coffee and cake beside the lotus pond.',
            noteTh: 'ปั่นกลับแวะ Busaba Cafe กาแฟและเค้กริมบึงบัว',
            noteZh: '骑车返程，在莲花池畔的Busaba咖啡馆歇歇脚，享用咖啡和蛋糕。',
          },
          {
            placeId: 'temple-light-up',
            arriveAfterMins: 420,
            noteEn: 'End day two with the evening temple light-up walk — a completely different Ayutthaya.',
            noteTh: 'ปิดท้ายวันสองด้วยการเดินชมวัดยามค่ำคืน อยุธยาอีกมิติ',
            noteZh: '以夜间寺庙灯光游结束第二天——体验截然不同的大城之美。',
          },
        ],
      },
    ],
  },

  '3d': {
    duration: '3d',
    totalMins: 1800,
    pace: 'easy',
    modeOfTransport: 'mixed',
    bikeRentalNote: {
      en: 'Rent a bicycle for all 3 days from UNIT 2 (around 60 THB/day). Day 3 ride to Bang Pa-In is 50 minutes each way.',
      th: 'เช่าจักรยาน 3 วันจาก UNIT 2 (ประมาณ 60 บาท/วัน) วันที่ 3 ขี่ไปบางปะอิน 50 นาทีทางเดียว',
      zh: '在UNIT 2租3天自行车（约60铢/天），第3天骑车去班帕因单程约50分钟。',
    },
    days: [
      {
        labelEn: 'Day 1 — UNESCO temples & riverside sunset',
        labelTh: 'วันที่ 1 — วัดมรดกโลก UNESCO และพระอาทิตย์ตกริมน้ำ',
        labelZh: '第一天——UNESCO寺庙与河畔日落',
        stops: [
          {
            placeId: 'chao-sam-phraya-museum',
            arriveAfterMins: 0,
            noteEn: 'Museum first — understand the gold, the kings, and the history before you see the ruins.',
            noteTh: 'พิพิธภัณฑ์ก่อน — รู้จักทองคำ กษัตริย์ และประวัติศาสตร์ก่อนชมซากปรัก',
            noteZh: '先参观博物馆——在看遗址前了解黄金、国王和历史。',
          },
          {
            placeId: 'wat-mahathat',
            arriveAfterMins: 75,
            noteEn: 'The Buddha-head tree. Take your time.',
            noteTh: 'ต้นไม้พระพักตร์ ชมอย่างละเอียด',
            noteZh: '佛头树，慢慢欣赏。',
          },
          {
            placeId: 'wat-ratchaburana',
            arriveAfterMins: 130,
            noteEn: 'Across the road from Wat Mahathat.',
            noteTh: 'ข้ามถนนจากวัดมหาธาตุ',
            noteZh: '在玛哈泰寺对面。',
          },
          {
            placeId: 'boat-noodles',
            arriveAfterMins: 170,
            noteEn: 'Lunch at the boat noodle stalls.',
            noteTh: 'กินข้าวเที่ยงที่แผงข้าวหมี่เรือ',
            noteZh: '在船面摊位午餐。',
          },
          {
            placeId: 'wat-phra-si-sanphet',
            arriveAfterMins: 215,
            noteEn: 'The three chedis in afternoon light.',
            noteTh: 'เจดีย์สามองค์ในแสงบ่าย',
            noteZh: '午后阳光下的三座佛塔。',
          },
          {
            placeId: 'wat-chaiwatthanaram',
            arriveAfterMins: 300,
            noteEn: 'Cycle to the riverbank for sunset at the most spectacular temple in Ayutthaya.',
            noteTh: 'ปั่นไปริมแม่น้ำ ชมพระอาทิตย์ตกที่วัดงามที่สุดในอยุธยา',
            noteZh: '骑车前往河畔，在大城最壮观的寺庙欣赏日落。',
          },
          {
            placeId: 'bang-lan-night-market',
            arriveAfterMins: 430,
            noteEn: 'Night market dinner — end day one the right way.',
            noteTh: 'อาหารค่ำที่ตลาดนัด ปิดท้ายวันแรกอย่างถูกต้อง',
            noteZh: '在夜市吃晚饭，完美收尾第一天。',
          },
        ],
      },
      {
        labelEn: 'Day 2 — Hidden temples & local life',
        labelTh: 'วันที่ 2 — วัดซ่อนเร้นและวิถีชาวบ้าน',
        labelZh: '第二天——隐秘寺庙与当地生活',
        stops: [
          {
            placeId: 'hua-ro-market',
            arriveAfterMins: 0,
            noteEn: 'Early start at the local market — fresh fruit, Thai breakfast, local atmosphere.',
            noteTh: 'เริ่มเช้าที่ตลาดท้องถิ่น ผลไม้สด อาหารเช้าไทย บรรยากาศท้องถิ่น',
            noteZh: '清早出发去当地市场——新鲜水果、泰式早餐、地道氛围。',
          },
          {
            placeId: 'wat-yai-chai-mongkhon',
            arriveAfterMins: 45,
            noteEn: 'The orange-robed Buddha statues. Calm, uncrowded, atmospheric.',
            noteTh: 'พระพุทธรูปคลุมผ้าส้ม เงียบสงบ ไม่แออัด บรรยากาศดีมาก',
            noteZh: '橙色袈裟的佛像，宁静，不拥挤，氛围极佳。',
          },
          {
            placeId: 'wat-phu-khao-thong',
            arriveAfterMins: 120,
            noteEn: 'Climb the stupa for the best panoramic view of Ayutthaya.',
            noteTh: 'ปีนเจดีย์เพื่อชมทิวทัศน์กว้างไกลที่ดีที่สุดของอยุธยา',
            noteZh: '登上佛塔，俯瞰大城最佳全景。',
          },
          {
            placeId: 'wat-lokayasutharam',
            arriveAfterMins: 180,
            noteEn: 'The reclining Buddha. Lunch break at the shade trees nearby.',
            noteTh: 'พระพุทธไสยาสน์ พักกลางวันใต้ต้นไม้ใกล้เคียง',
            noteZh: '卧佛，在附近树荫下享用午餐。',
          },
          {
            placeId: 'pom-phet',
            arriveAfterMins: 250,
            noteEn: 'The river confluence fortress — a great spot to sit and watch the water traffic.',
            noteTh: 'ป้อมปราการที่จุดบรรจบแม่น้ำ จุดนั่งชมการจราจรทางน้ำที่ดี',
            noteZh: '河流交汇处的城堡，坐下来看看来往船只。',
          },
          {
            placeId: 'roti-sai-mai',
            arriveAfterMins: 310,
            noteEn: 'Pick up a bag of roti sai mai on the way back for a sweet treat.',
            noteTh: 'ซื้อโรตีสายไหมระหว่างทางกลับ ของหวานอร่อย',
            noteZh: '返程路上买一包棉花糖卷饼当甜点。',
          },
          {
            placeId: 'busaba-cafe',
            arriveAfterMins: 360,
            noteEn: 'Afternoon coffee at Busaba. Sit by the lotus pond and rest.',
            noteTh: 'กาแฟบ่ายที่ Busaba นั่งริมบึงบัวพักผ่อน',
            noteZh: '在Busaba咖啡馆享用下午咖啡，坐在莲花池边休息。',
          },
          {
            placeId: 'temple-light-up',
            arriveAfterMins: 450,
            noteEn: 'Finish day two with the evening temple light-up walk.',
            noteTh: 'ปิดท้ายวันสองด้วยการเดินชมวัดยามค่ำคืน',
            noteZh: '以夜间寺庙灯光游为第二天画上句号。',
          },
        ],
      },
      {
        labelEn: 'Day 3 — Royal Palace & afternoon cafe',
        labelTh: 'วันที่ 3 — พระราชวังและคาเฟ่บ่าย',
        labelZh: '第三天——王宫与下午咖啡',
        stops: [
          {
            placeId: 'bang-pa-in-royal-palace',
            arriveAfterMins: 0,
            noteEn: 'Morning ride south to Bang Pa-In Royal Palace — 50 min each way along the river road. Closes 15:30; arrive by 09:30 to have enough time.',
            noteTh: 'ขี่จักรยานไปทางใต้ถึงพระราชวังบางปะอิน 50 นาทีทางเดียวตามถนนริมแม่น้ำ ปิด 15:30 มาตอน 09:30',
            noteZh: '早晨沿河边小路骑行向南前往班帕因王宫，单程50分钟。15:30关闭，建议09:30前到达。',
          },
          {
            placeId: 'ayothaya-floating-market',
            arriveAfterMins: 210,
            noteEn: 'Stop at the floating market on the way back north for lunch and a boat ride.',
            noteTh: 'แวะตลาดน้ำระหว่างทางกลับเหนือ กินข้าวเที่ยงและนั่งเรือ',
            noteZh: '返程途中在水上市场停留，享用午餐和游船体验。',
          },
          {
            placeId: 'busaba-cafe',
            arriveAfterMins: 340,
            noteEn: 'Afternoon coffee and cake — a gentle end to an active 3-day adventure.',
            noteTh: 'กาแฟและเค้กบ่าย ปิดท้ายการผจญภัย 3 วันอย่างอิ่มเอม',
            noteZh: '下午茶与蛋糕——为三天精彩冒险画上温柔的句号。',
          },
          {
            placeId: 'temple-light-up',
            arriveAfterMins: 430,
            noteEn: 'One last evening light-up walk — say goodbye to Ayutthaya\'s ancient temples under the stars.',
            noteTh: 'เดินชมวัดยามค่ำครั้งสุดท้าย อำลาวัดโบราณภายใต้แสงดาว',
            noteZh: '最后一次夜间灯光游，在繁星下与大城古寺道别。',
          },
        ],
      },
    ],
  },
}

export function getItinerary(duration: string): Itinerary | undefined {
  return ITINERARIES[duration as ItineraryDuration]
}

export const DURATION_ORDER: ItineraryDuration[] = ['3hr', '6hr', '1d', '2d', '3d']

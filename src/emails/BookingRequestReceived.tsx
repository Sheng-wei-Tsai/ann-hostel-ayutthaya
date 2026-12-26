import {
  Html, Head, Body, Container, Section, Heading, Text, Hr, Preview, Font,
} from '@react-email/components'

interface Props {
  reservationCode: string
  guestName: string
  checkIn: string
  checkOut: string
  totalThb: number
  locale: string
}

const copy = {
  en: {
    preview: 'Your UNIT 2 booking request was received',
    heading: 'Request Received',
    greeting: (name: string) => `Hi ${name},`,
    body: "We've received your booking request at UNIT 2 Hostel. The owner will review it and confirm within 24 hours.",
    codeLabel: 'Booking Reference',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    total: 'Total',
    payNote: 'Pay in cash at check-in. Each bed costs 350 THB per night, or 300 THB per night for stays of 7 nights or more.',
    contact: 'Need to reach us? WhatsApp +66 990022486 or email unittwo.ayu@gmail.com',
    address: '77/5 Ho Rattanachai, Ayutthaya, Thailand',
    footer: '© UNIT 2 Co-working Space & Hostel, Ayutthaya',
  },
  th: {
    preview: 'UNIT 2 ได้รับคำขอจองของคุณแล้ว',
    heading: 'รับคำขอแล้ว',
    greeting: (name: string) => `สวัสดีคุณ ${name}`,
    body: 'เราได้รับคำขอจองที่พักที่ UNIT 2 Hostel แล้ว เจ้าของจะตรวจสอบและยืนยันภายใน 24 ชั่วโมง',
    codeLabel: 'รหัสอ้างอิงการจอง',
    checkIn: 'วันเช็คอิน',
    checkOut: 'วันเช็คเอาต์',
    total: 'ยอดรวม',
    payNote: 'ชำระเงินสดเมื่อเช็คอิน ราคาเตียงละ 350 บาทต่อคืน พักตั้งแต่ 7 คืนขึ้นไป ราคาเตียงละ 300 บาทต่อคืน',
    contact: 'ติดต่อเรา: WhatsApp +66 990022486 หรืออีเมล unittwo.ayu@gmail.com',
    address: '77/5 โฮ รัตนาไชย อยุธยา ประเทศไทย',
    footer: '© UNIT 2 Co-working Space & Hostel, อยุธยา',
  },
  zh: {
    preview: 'UNIT 2 已收到您的预订申请',
    heading: '申请已收到',
    greeting: (name: string) => `您好 ${name}，`,
    body: '我们已收到您在 UNIT 2 旅馆的预订申请，房主将在 24 小时内审核并确认。',
    codeLabel: '预订参考编号',
    checkIn: '入住日期',
    checkOut: '退房日期',
    total: '总计',
    payNote: '入住时以现金支付。每张床每晚 350 泰铢，连住 7 晚及以上每晚 300 泰铢。',
    contact: '需要联系我们？WhatsApp +66 990022486 或发邮件至 unittwo.ayu@gmail.com',
    address: '泰国大城府 Ho Rattanachai 77/5',
    footer: '© UNIT 2 联合办公空间 & 旅馆，大城府',
  },
}

export function BookingRequestReceived({ reservationCode, guestName, checkIn, checkOut, totalThb, locale }: Props) {
  const t = copy[locale as keyof typeof copy] ?? copy.en

  return (
    <Html lang={locale === 'th' ? 'th' : locale === 'zh' ? 'zh' : 'en'}>
      <Head>
        <Font fontFamily="DM Serif Display" fallbackFontFamily="Georgia"
          webFont={{ url: 'https://fonts.gstatic.com/s/dmserifdisplay/v15/-nFnOHM81r4j6k0gjALR8uVHf6iMf7_HQ.woff2', format: 'woff2' }}
          fontWeight={400} fontStyle="normal" />
      </Head>
      <Preview>{t.preview}</Preview>
      <Body style={{ backgroundColor: '#FAF4E7', fontFamily: 'Georgia, serif', margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
          <Section style={{ textAlign: 'center', paddingBottom: 24 }}>
            <Heading style={{ color: '#6C5242', fontSize: 28, fontWeight: 400, margin: 0 }}>UNIT 2</Heading>
            <Text style={{ color: '#8FA89B', fontSize: 12, margin: '4px 0 0', letterSpacing: 2 }}>HOSTEL · AYUTTHAYA</Text>
          </Section>
          <Hr style={{ borderColor: '#E8DCC4', margin: '0 0 32px' }} />
          <Section>
            <Heading style={{ color: '#6C5242', fontSize: 22, fontWeight: 400 }}>{t.heading}</Heading>
            <Text style={{ color: '#2B2420', fontSize: 16, lineHeight: 1.6 }}>{t.greeting(guestName)}</Text>
            <Text style={{ color: '#2B2420', fontSize: 16, lineHeight: 1.6 }}>{t.body}</Text>
          </Section>
          <Section style={{ backgroundColor: '#E8DCC4', borderRadius: 8, padding: '16px 24px', margin: '24px 0' }}>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: 0, letterSpacing: 1 }}>{t.codeLabel}</Text>
            <Text style={{ color: '#2B2420', fontSize: 28, fontWeight: 700, margin: '4px 0 0', letterSpacing: 4, fontFamily: 'monospace' }}>
              {reservationCode}
            </Text>
          </Section>
          <Section style={{ margin: '24px 0' }}>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: '0 0 4px', letterSpacing: 1 }}>{t.checkIn}</Text>
            <Text style={{ color: '#2B2420', fontSize: 16, margin: '0 0 12px' }}>{checkIn}</Text>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: '0 0 4px', letterSpacing: 1 }}>{t.checkOut}</Text>
            <Text style={{ color: '#2B2420', fontSize: 16, margin: '0 0 12px' }}>{checkOut}</Text>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: '0 0 4px', letterSpacing: 1 }}>{t.total}</Text>
            <Text style={{ color: '#2B2420', fontSize: 16, margin: 0 }}>{totalThb.toLocaleString()} THB</Text>
          </Section>
          <Section style={{ backgroundColor: '#FAF4E7', border: '1px solid #E8DCC4', borderRadius: 8, padding: '16px 24px', margin: '24px 0' }}>
            <Text style={{ color: '#2B2420', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{t.payNote}</Text>
          </Section>
          <Hr style={{ borderColor: '#E8DCC4', margin: '24px 0' }} />
          <Section style={{ textAlign: 'center' }}>
            <Text style={{ color: '#6C5242', fontSize: 14 }}>{t.address}</Text>
            <Text style={{ color: '#8FA89B', fontSize: 12 }}>{t.contact}</Text>
            <Text style={{ color: '#8FA89B', fontSize: 11 }}>{t.footer}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default BookingRequestReceived

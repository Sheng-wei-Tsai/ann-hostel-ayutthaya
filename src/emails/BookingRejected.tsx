import {
  Html, Head, Body, Container, Section, Heading, Text, Hr, Preview, Font,
} from '@react-email/components'

interface Props {
  reservationCode: string
  guestName: string
  checkIn: string
  checkOut: string
  reason?: string | null
  locale: string
}

const copy = {
  en: {
    preview: 'Update on your UNIT 2 booking request',
    heading: 'Booking Unavailable',
    greeting: (name: string) => `Hi ${name},`,
    body: "Unfortunately we're unable to accommodate your booking request at this time.",
    codeLabel: 'Booking Reference',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    reasonLabel: "Owner's note",
    suggestion: 'Please try different dates or contact us on WhatsApp to check availability.',
    contact: 'WhatsApp +66 990022486 or email unittwo.ayu@gmail.com',
    address: '77/5 Ho Ratthanachai, Ayutthaya, Thailand',
    footer: '© UNIT 2 Co-working Space & Hostel, Ayutthaya',
  },
  th: {
    preview: 'อัปเดตเกี่ยวกับคำขอจองที่ UNIT 2',
    heading: 'ขออภัย ไม่สามารถจองได้',
    greeting: (name: string) => `สวัสดีคุณ ${name}`,
    body: 'ขออภัย เราไม่สามารถรับคำขอจองของคุณได้ในขณะนี้',
    codeLabel: 'รหัสอ้างอิงการจอง',
    checkIn: 'วันเช็คอิน',
    checkOut: 'วันเช็คเอาต์',
    reasonLabel: 'หมายเหตุ',
    suggestion: 'กรุณาลองเปลี่ยนวันพัก หรือติดต่อเราทาง WhatsApp เพื่อตรวจสอบห้องว่าง',
    contact: 'WhatsApp +66 990022486 หรืออีเมล unittwo.ayu@gmail.com',
    address: '77/5 โฮ รัตนาไชย อยุธยา ประเทศไทย',
    footer: '© UNIT 2 Co-working Space & Hostel, อยุธยา',
  },
  zh: {
    preview: 'UNIT 2 预订申请最新状态',
    heading: '预订无法确认',
    greeting: (name: string) => `您好 ${name}，`,
    body: '很抱歉，我们目前无法接受您的预订申请。',
    codeLabel: '预订参考编号',
    checkIn: '入住日期',
    checkOut: '退房日期',
    reasonLabel: '房主留言',
    suggestion: '请尝试其他日期，或通过 WhatsApp 联系我们查询可用床位。',
    contact: 'WhatsApp +66 990022486 或发邮件至 unittwo.ayu@gmail.com',
    address: '泰国大城府 Ho Ratthanachai 77/5',
    footer: '© UNIT 2 联合办公空间 & 旅馆，大城府',
  },
}

export function BookingRejected({ reservationCode, guestName, checkIn, checkOut, reason, locale }: Props) {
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
            <Text style={{ color: '#2B2420', fontSize: 24, fontWeight: 700, margin: '4px 0 0', letterSpacing: 4, fontFamily: 'monospace' }}>
              {reservationCode}
            </Text>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: '12px 0 2px', letterSpacing: 1 }}>{t.checkIn}</Text>
            <Text style={{ color: '#2B2420', fontSize: 15, margin: 0 }}>{checkIn}</Text>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: '8px 0 2px', letterSpacing: 1 }}>{t.checkOut}</Text>
            <Text style={{ color: '#2B2420', fontSize: 15, margin: 0 }}>{checkOut}</Text>
          </Section>
          {reason && (
            <Section style={{ backgroundColor: '#FAF4E7', border: '1px solid #E8DCC4', borderRadius: 8, padding: '16px 24px', margin: '16px 0' }}>
              <Text style={{ color: '#6C5242', fontSize: 12, margin: '0 0 6px', letterSpacing: 1 }}>{t.reasonLabel}</Text>
              <Text style={{ color: '#2B2420', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{reason}</Text>
            </Section>
          )}
          <Section>
            <Text style={{ color: '#2B2420', fontSize: 15, lineHeight: 1.6 }}>{t.suggestion}</Text>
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

export default BookingRejected

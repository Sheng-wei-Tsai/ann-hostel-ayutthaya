import {
  Html, Head, Body, Container, Section, Heading, Text, Hr, Preview, Font,
} from '@react-email/components'

interface Props {
  reservationCode: string
  guestName: string
  checkIn: string
  checkOut: string
  locale: string
}

const copy = {
  en: {
    preview: 'Your UNIT 2 booking request has expired',
    heading: 'Request Expired',
    greeting: (name: string) => `Hi ${name},`,
    body: "Your booking request has expired because we didn't confirm it within 48 hours. We're sorry for the inconvenience.",
    codeLabel: 'Booking Reference',
    suggestion: 'Please submit a new request on our website, or contact us directly on WhatsApp to check current availability.',
    contact: 'WhatsApp +66 990022486 or email unittwo.ayu@gmail.com',
    address: '77/5 Ho Ratthanachai, Ayutthaya, Thailand',
    footer: '© UNIT 2 Co-working Space & Hostel, Ayutthaya',
  },
  th: {
    preview: 'คำขอจองที่ UNIT 2 ของคุณหมดอายุแล้ว',
    heading: 'คำขอจองหมดอายุ',
    greeting: (name: string) => `สวัสดีคุณ ${name}`,
    body: 'คำขอจองของคุณหมดอายุแล้ว เนื่องจากเราไม่สามารถยืนยันได้ภายใน 48 ชั่วโมง ขออภัยในความไม่สะดวก',
    codeLabel: 'รหัสอ้างอิงการจอง',
    suggestion: 'กรุณาส่งคำขอใหม่บนเว็บไซต์ หรือติดต่อเราทาง WhatsApp เพื่อตรวจสอบห้องว่าง',
    contact: 'WhatsApp +66 990022486 หรืออีเมล unittwo.ayu@gmail.com',
    address: '77/5 โฮ รัตนาไชย อยุธยา ประเทศไทย',
    footer: '© UNIT 2 Co-working Space & Hostel, อยุธยา',
  },
  zh: {
    preview: 'UNIT 2 预订申请已过期',
    heading: '预订申请已过期',
    greeting: (name: string) => `您好 ${name}，`,
    body: '由于我们未能在 48 小时内确认，您的预订申请已过期。对此造成的不便深表歉意。',
    codeLabel: '预订参考编号',
    suggestion: '请在我们的网站重新提交申请，或通过 WhatsApp 直接联系我们查询当前可用情况。',
    contact: 'WhatsApp +66 990022486 或发邮件至 unittwo.ayu@gmail.com',
    address: '泰国大城府 Ho Ratthanachai 77/5',
    footer: '© UNIT 2 联合办公空间 & 旅馆，大城府',
  },
}

export function BookingExpired({ reservationCode, guestName, checkIn, checkOut, locale }: Props) {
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
            <Text style={{ color: '#6C5242', fontSize: 13, margin: '8px 0 2px' }}>{checkIn} → {checkOut}</Text>
          </Section>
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

export default BookingExpired

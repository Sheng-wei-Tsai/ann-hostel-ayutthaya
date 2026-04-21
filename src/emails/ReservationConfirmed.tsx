import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Heading,
  Text,
  Hr,
  Row,
  Column,
  Preview,
  Font,
} from '@react-email/components'

interface Props {
  reservationCode: string
  guestName: string
  checkIn: string
  checkOut: string
  totalThb: number
  depositThb: number
  locale: string
}

const copy = {
  en: {
    preview: 'Your UNIT 2 booking is confirmed',
    heading: 'Booking Confirmed',
    greeting: (name: string) => `Hi ${name},`,
    body: 'Your beds at UNIT 2 Hostel are booked. We look forward to welcoming you to Ayutthaya.',
    codeLabel: 'Confirmation Code',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    deposit: 'Deposit Paid',
    total: 'Total',
    lockboxNote: 'Your lockbox code will be revealed 24 hours before check-in at:',
    address: '77/5 Ho Ratthanachai, Ayutthaya, Thailand',
    contact: 'Questions? WhatsApp +66 990022486 or email unittwo.ayu@gmail.com',
    footer: '© UNIT 2 Co-working Space & Hostel, Ayutthaya',
  },
  th: {
    preview: 'ยืนยันการจองห้องพักที่ UNIT 2',
    heading: 'ยืนยันการจองเรียบร้อยแล้ว',
    greeting: (name: string) => `สวัสดีคุณ ${name}`,
    body: 'การจองที่พักที่ UNIT 2 Hostel ของคุณได้รับการยืนยันแล้ว ยินดีต้อนรับสู่อยุธยา',
    codeLabel: 'รหัสการจอง',
    checkIn: 'วันเช็คอิน',
    checkOut: 'วันเช็คเอาต์',
    deposit: 'มัดจำที่ชำระแล้ว',
    total: 'ยอดรวม',
    lockboxNote: 'รหัสล็อคตู้เก็บสัมภาระจะถูกเปิดเผย 24 ชั่วโมงก่อนเช็คอินที่:',
    address: '77/5 โฮ รัตนาไชย อยุธยา ประเทศไทย',
    contact: 'มีคำถาม? WhatsApp +66 990022486 หรืออีเมล unittwo.ayu@gmail.com',
    footer: '© UNIT 2 Co-working Space & Hostel, อยุธยา',
  },
  zh: {
    preview: '您在 UNIT 2 的预订已确认',
    heading: '预订已确认',
    greeting: (name: string) => `您好 ${name}，`,
    body: '您在 UNIT 2 旅馆的床位已预订成功，期待您的到来。',
    codeLabel: '预订确认码',
    checkIn: '入住日期',
    checkOut: '退房日期',
    deposit: '已付押金',
    total: '总计',
    lockboxNote: '入住前 24 小时，您可在以下链接获取储物柜密码：',
    address: '泰国大城府 Ho Ratthanachai 77/5',
    contact: '有疑问？WhatsApp +66 990022486 或发送邮件至 unittwo.ayu@gmail.com',
    footer: '© UNIT 2 联合办公空间 & 旅馆，大城府',
  },
}

export function ReservationConfirmed({
  reservationCode,
  guestName,
  checkIn,
  checkOut,
  totalThb,
  depositThb,
  locale,
}: Props) {
  const t = copy[locale as keyof typeof copy] ?? copy.en
  const confirmUrl = `${process.env.NEXT_PUBLIC_URL}/${locale}/reservations/${reservationCode}`

  return (
    <Html lang={locale === 'th' ? 'th' : locale === 'zh' ? 'zh' : 'en'}>
      <Head>
        <Font
          fontFamily="DM Serif Display"
          fallbackFontFamily="Georgia"
          webFont={{ url: 'https://fonts.gstatic.com/s/dmserifdisplay/v15/-nFnOHM81r4j6k0gjALR8uVHf6iMf7_HQ.woff2', format: 'woff2' }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>{t.preview}</Preview>
      <Body style={{ backgroundColor: '#FAF4E7', fontFamily: 'Georgia, serif', margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
          {/* Header */}
          <Section style={{ textAlign: 'center', paddingBottom: 24 }}>
            <Heading style={{ color: '#6C5242', fontSize: 28, fontWeight: 400, margin: 0 }}>
              UNIT 2
            </Heading>
            <Text style={{ color: '#8FA89B', fontSize: 12, margin: '4px 0 0', letterSpacing: 2 }}>
              HOSTEL · AYUTTHAYA
            </Text>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '0 0 32px' }} />

          {/* Body */}
          <Section>
            <Heading style={{ color: '#6C5242', fontSize: 22, fontWeight: 400 }}>
              {t.heading}
            </Heading>
            <Text style={{ color: '#2B2420', fontSize: 16, lineHeight: 1.6 }}>
              {t.greeting(guestName)}
            </Text>
            <Text style={{ color: '#2B2420', fontSize: 16, lineHeight: 1.6 }}>{t.body}</Text>
          </Section>

          {/* Confirmation code */}
          <Section style={{ backgroundColor: '#E8DCC4', borderRadius: 8, padding: '16px 24px', margin: '24px 0' }}>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: 0, letterSpacing: 1 }}>
              {t.codeLabel}
            </Text>
            <Text style={{ color: '#2B2420', fontSize: 28, fontWeight: 700, margin: '4px 0 0', letterSpacing: 4, fontFamily: 'monospace' }}>
              {reservationCode}
            </Text>
          </Section>

          {/* Stay details */}
          <Section style={{ margin: '24px 0' }}>
            <Row>
              <Column>
                <Text style={{ color: '#6C5242', fontSize: 12, margin: 0, letterSpacing: 1 }}>{t.checkIn}</Text>
                <Text style={{ color: '#2B2420', fontSize: 16, margin: '4px 0 0' }}>{checkIn}</Text>
              </Column>
              <Column>
                <Text style={{ color: '#6C5242', fontSize: 12, margin: 0, letterSpacing: 1 }}>{t.checkOut}</Text>
                <Text style={{ color: '#2B2420', fontSize: 16, margin: '4px 0 0' }}>{checkOut}</Text>
              </Column>
            </Row>
            <Hr style={{ borderColor: '#E8DCC4', margin: '16px 0' }} />
            <Row>
              <Column>
                <Text style={{ color: '#6C5242', fontSize: 12, margin: 0, letterSpacing: 1 }}>{t.deposit}</Text>
                <Text style={{ color: '#2B2420', fontSize: 16, margin: '4px 0 0' }}>{depositThb.toLocaleString()} THB</Text>
              </Column>
              <Column>
                <Text style={{ color: '#6C5242', fontSize: 12, margin: 0, letterSpacing: 1 }}>{t.total}</Text>
                <Text style={{ color: '#2B2420', fontSize: 16, margin: '4px 0 0' }}>{totalThb.toLocaleString()} THB</Text>
              </Column>
            </Row>
          </Section>

          {/* Lockbox note */}
          <Section style={{ backgroundColor: '#FAF4E7', border: '1px solid #E8DCC4', borderRadius: 8, padding: '16px 24px', margin: '24px 0' }}>
            <Text style={{ color: '#2B2420', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
              {t.lockboxNote}
            </Text>
            <Text style={{ color: '#C89B4A', fontSize: 14, margin: '8px 0 0' }}>
              {confirmUrl}
            </Text>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '24px 0' }} />

          {/* Footer */}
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

export default ReservationConfirmed

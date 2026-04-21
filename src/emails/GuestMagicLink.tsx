import {
  Html, Head, Body, Container, Section, Heading, Text, Button, Hr, Preview,
} from '@react-email/components'

interface Props {
  magicUrl: string
  locale?: string
}

const copy = {
  en: {
    preview: 'Your UNIT 2 sign-in link',
    heading: 'Sign in to UNIT 2',
    body: 'Click the button below to sign in. This link expires in 1 hour.',
    cta: 'Sign In',
    ignore: "If you didn't request this, you can safely ignore it.",
    footer: '© UNIT 2 Co-working Space & Hostel, Ayutthaya',
  },
  th: {
    preview: 'ลิงค์เข้าสู่ระบบ UNIT 2 ของคุณ',
    heading: 'เข้าสู่ระบบ UNIT 2',
    body: 'คลิกปุ่มด้านล่างเพื่อเข้าสู่ระบบ ลิงค์นี้จะหมดอายุใน 1 ชั่วโมง',
    cta: 'เข้าสู่ระบบ',
    ignore: 'หากคุณไม่ได้ร้องขอ ให้ละเว้นอีเมลนี้',
    footer: '© UNIT 2 Co-working Space & Hostel, อยุธยา',
  },
  zh: {
    preview: '您的 UNIT 2 登录链接',
    heading: '登录 UNIT 2',
    body: '点击下方按钮登录。此链接将在 1 小时后失效。',
    cta: '立即登录',
    ignore: '如果您未发起此请求，请忽略此邮件。',
    footer: '© UNIT 2 联合办公空间 & 青旅，大城府',
  },
}

export function GuestMagicLink({ magicUrl, locale = 'en' }: Props) {
  const t = copy[locale as keyof typeof copy] ?? copy.en

  return (
    <Html lang={locale === 'th' ? 'th' : locale === 'zh' ? 'zh' : 'en'}>
      <Head />
      <Preview>{t.preview}</Preview>
      <Body style={{ backgroundColor: '#FAF4E7', fontFamily: 'Georgia, serif', margin: 0 }}>
        <Container style={{ maxWidth: 480, margin: '40px auto', padding: '0 16px' }}>
          <Section style={{ textAlign: 'center', paddingBottom: 24 }}>
            <Heading style={{ color: '#6C5242', fontSize: 24, fontWeight: 400, margin: 0 }}>
              UNIT 2
            </Heading>
            <Text style={{ color: '#8FA89B', fontSize: 11, margin: '4px 0 0', letterSpacing: 2 }}>
              HOSTEL · AYUTTHAYA
            </Text>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '0 0 24px' }} />

          <Section>
            <Heading style={{ color: '#6C5242', fontSize: 20, fontWeight: 400 }}>
              {t.heading}
            </Heading>
            <Text style={{ color: '#2B2420', fontSize: 16, lineHeight: 1.6 }}>
              {t.body}
            </Text>
            <Button
              href={magicUrl}
              style={{
                backgroundColor: '#B86B4B',
                color: '#FAF4E7',
                borderRadius: 6,
                padding: '12px 24px',
                fontSize: 16,
                textDecoration: 'none',
                display: 'inline-block',
                marginTop: 16,
              }}
            >
              {t.cta}
            </Button>
            <Text style={{ color: '#8FA89B', fontSize: 12, marginTop: 24 }}>
              {t.ignore}
            </Text>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '24px 0' }} />

          <Section style={{ textAlign: 'center' }}>
            <Text style={{ color: '#8FA89B', fontSize: 11 }}>{t.footer}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default GuestMagicLink

import { Html, Head, Body, Container, Section, Heading, Text, Button, Hr } from '@react-email/components'

interface Props {
  magicUrl: string
}

export function AdminMagicLink({ magicUrl }: Props) {
  return (
    <Html lang="en">
      <Head />
      <Body style={{ backgroundColor: '#FAF4E7', fontFamily: 'Georgia, serif', margin: 0 }}>
        <Container style={{ maxWidth: 480, margin: '40px auto', padding: '0 16px' }}>
          <Section style={{ textAlign: 'center', paddingBottom: 24 }}>
            <Heading style={{ color: '#6C5242', fontSize: 24, fontWeight: 400, margin: 0 }}>
              UNIT 2 Admin
            </Heading>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '0 0 24px' }} />

          <Section>
            <Text style={{ color: '#2B2420', fontSize: 16, lineHeight: 1.6 }}>
              Click the button below to log in to your admin dashboard. This link expires in 15 minutes.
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
              Log in to Admin
            </Button>
            <Text style={{ color: '#8FA89B', fontSize: 12, marginTop: 24 }}>
              If you didn&apos;t request this, you can safely ignore it.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default AdminMagicLink

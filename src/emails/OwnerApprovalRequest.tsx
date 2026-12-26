import { hostel } from '@/lib/hostel'
// Owner-only email. Contains approve/reject links (HMAC-signed JWTs).
// Never send to guests.

import messages from '../../messages/en.json'
import {
  Html, Head, Body, Container, Section, Heading, Text, Hr, Link, Preview, Font,
} from '@react-email/components'

interface Props {
  reservationCode: string
  guestName: string
  guestEmail: string
  guestPhone?: string | null
  checkIn: string
  checkOut: string
  totalThb: number
  approveUrl: string
  rejectUrl: string
  whatsappUrl: string
}

export function OwnerApprovalRequest({
  reservationCode,
  guestName,
  guestEmail,
  guestPhone,
  checkIn,
  checkOut,
  totalThb,
  approveUrl,
  rejectUrl,
  whatsappUrl,
}: Props) {
  return (
    <Html lang="en">
      <Head>
        <Font fontFamily="DM Serif Display" fallbackFontFamily="Georgia"
          webFont={{ url: 'https://fonts.gstatic.com/s/dmserifdisplay/v15/-nFnOHM81r4j6k0gjALR8uVHf6iMf7_HQ.woff2', format: 'woff2' }}
          fontWeight={400} fontStyle="normal" />
      </Head>
      <Preview>New booking request from {guestName} — {checkIn}</Preview>
      <Body style={{ backgroundColor: '#FAF4E7', fontFamily: 'Georgia, serif', margin: 0 }}>
        <Container style={{ maxWidth: 560, margin: '40px auto', padding: '0 16px' }}>
          <Section style={{ textAlign: 'center', paddingBottom: 24 }}>
            <Heading style={{ color: '#6C5242', fontSize: 28, fontWeight: 400, margin: 0 }}>UNIT 2</Heading>
            <Text style={{ color: '#8FA89B', fontSize: 12, margin: '4px 0 0', letterSpacing: 2 }}>NEW BOOKING REQUEST</Text>
          </Section>
          <Hr style={{ borderColor: '#E8DCC4', margin: '0 0 32px' }} />

          <Section>
            <Heading style={{ color: '#6C5242', fontSize: 20, fontWeight: 400 }}>
              {guestName} wants to stay
            </Heading>
            <Text style={{ color: '#2B2420', fontSize: 15, lineHeight: 1.6 }}>
              <strong>Code:</strong> {reservationCode}<br />
              <strong>Email:</strong> {guestEmail}<br />
              {guestPhone && <><strong>Phone:</strong> {guestPhone}<br /></>}
              <strong>Check-in:</strong> {checkIn} · {hostel.checkIn}<br />
              <strong>Check-out:</strong> {checkOut} · {hostel.checkOut}<br />
              <strong>Total:</strong> {totalThb.toLocaleString()} THB ({messages.book.guest.cashNote})
            </Text>
          </Section>

          {/* Chat with guest first */}
          <Section style={{ margin: '24px 0' }}>
            <Link href={whatsappUrl}
              style={{ backgroundColor: '#25D366', color: '#ffffff', padding: '12px 24px', borderRadius: 8, textDecoration: 'none', fontSize: 15, fontFamily: 'Georgia, serif', display: 'inline-block' }}>
              💬 Chat with Guest on WhatsApp
            </Link>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '24px 0' }} />

          {/* Decision buttons */}
          <Section style={{ margin: '24px 0' }}>
            <Text style={{ color: '#6C5242', fontSize: 13, margin: '0 0 16px', letterSpacing: 1 }}>
              ONE-CLICK DECISION (link expires in 48h)
            </Text>
            <table style={{ width: '100%' }}>
              <tr>
                <td style={{ paddingRight: 8 }}>
                  <Link href={approveUrl}
                    style={{ backgroundColor: '#4A7C59', color: '#ffffff', padding: '14px 0', borderRadius: 8, textDecoration: 'none', fontSize: 16, fontFamily: 'Georgia, serif', display: 'block', textAlign: 'center' }}>
                    ✓ Approve
                  </Link>
                </td>
                <td style={{ paddingLeft: 8 }}>
                  <Link href={rejectUrl}
                    style={{ backgroundColor: '#C0392B', color: '#ffffff', padding: '14px 0', borderRadius: 8, textDecoration: 'none', fontSize: 16, fontFamily: 'Georgia, serif', display: 'block', textAlign: 'center' }}>
                    ✕ Reject
                  </Link>
                </td>
              </tr>
            </table>
          </Section>

          <Section style={{ backgroundColor: '#FAF4E7', border: '1px solid #E8DCC4', borderRadius: 8, padding: '12px 16px', margin: '16px 0' }}>
            <Text style={{ color: '#6C5242', fontSize: 12, margin: 0 }}>
              If you do not act within 48 hours the request will auto-expire and the bed will be freed.
            </Text>
          </Section>

          <Hr style={{ borderColor: '#E8DCC4', margin: '24px 0' }} />
          <Section style={{ textAlign: 'center' }}>
            <Text style={{ color: '#8FA89B', fontSize: 11 }}>© {hostel.name}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default OwnerApprovalRequest

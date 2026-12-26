import { hostel } from '@/lib/hostel'
import { siteUrl } from '@/lib/site-url'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'legal' })
  return { title: t('termsTitle') }
}

const CONTACT_EMAIL = 'unittwo.ayu@gmail.com'
const EFFECTIVE_DATE = '1 May 2025'

function TranslationPending({ locale }: { locale: string }) {
  if (locale === 'en') return null
  const notice: Record<string, string> = {
    th: 'หมายเหตุ: เอกสารนี้อยู่ระหว่างการแปล ฉบับภาษาอังกฤษมีผลบังคับใช้',
    zh: '注：本文件正在翻译中。以英文版本为准。',
  }
  const msg = notice[locale]
  if (!msg) return null
  return (
    <div className="bg-sand/40 border border-sand rounded-lg px-5 py-3 mb-8 text-sm text-charcoal/70">
      {msg}
    </div>
  )
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'legal' })

  return (
    <main className="bg-cream min-h-[100dvh]">
      <div className="max-w-3xl mx-auto px-5 pt-28 pb-20">
        <p className="eyebrow text-gold/60 mb-4 uppercase tracking-widest text-xs">Legal</p>
        <h1 className="font-display text-4xl md:text-5xl text-charcoal mb-2">{t('termsTitle')}</h1>
        <p className="text-sm text-charcoal/40 mb-10">Effective: {EFFECTIVE_DATE}</p>

        <TranslationPending locale={locale} />

        <div className="prose prose-charcoal max-w-none text-charcoal/80 leading-relaxed space-y-8">

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">1. The Booking</h2>
            <p>
              When you submit a booking request on {new URL(siteUrl()).hostname}, your selected beds are placed in a
              <strong> pending hold</strong> for up to 48 hours while the owner reviews your request.
              No payment is taken at this stage.
            </p>
            <p className="mt-2">
              You will receive a confirmation email when the owner approves your booking. If the owner does not
              respond within 48 hours, the hold is automatically released and you are notified by email.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">2. Payment</h2>
            <p>
              UNIT 2 is a <strong>cash-on-arrival</strong> property. No online payment is required or accepted.
              The full amount is due in Thai Baht (THB) when you check in.
            </p>
            <p className="mt-2">
              Current rate: <strong>350 THB per person per night</strong>. Rates may change; the rate shown at
              booking confirmation is the rate that applies to your stay.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">3. Cancellation</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Before approval:</strong> Your hold expires automatically if the owner does not approve within 48 hours.
                You can also contact us to withdraw your request at any time before approval.
              </li>
              <li>
                <strong>After approval:</strong> Please notify us as soon as possible by email or WhatsApp if you need to cancel.
                Because we are a small 8-bed hostel, late cancellations significantly affect our capacity.
              </li>
              <li>
                <strong>No-shows:</strong> Beds held for confirmed bookings that are not checked in by 22:00 on the check-in
                date may be released at the owner&apos;s discretion.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">4. Rejection</h2>
            <p>
              UNIT 2 reserves the right to decline any booking request at our sole discretion, including but not limited
              to situations where the hostel is at capacity, the requested dates conflict with existing bookings, or the
              request does not meet our house rules. A rejection email will be sent promptly.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">5. Check-in &amp; Check-out</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Check-in: from {hostel.checkIn} (self-check-in available with lockbox code sent in confirmation email).</li>
              <li>Check-out: by {hostel.checkOut}.</li>
              <li>Early check-in and late check-out subject to availability — contact us in advance.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">6. Guest Responsibilities</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Guests must be 18 years or older unless accompanied by a guardian.</li>
              <li>Quiet hours: 22:00–07:00. Guests should be respectful of other travellers.</li>
              <li>No smoking inside the hostel premises.</li>
              <li>Guests are responsible for the security of their own valuables.</li>
              <li>UNIT 2 accepts no liability for theft or damage to personal property.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">7. Dormitory Gender Policy</h2>
            <p>
              The Male Dorm (4 beds) is reserved for male guests and the Female Dorm (4 beds) for female guests.
              This policy is enforced at booking and at check-in. Misrepresentation of gender may result in
              cancellation of the booking.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">8. Governing Law</h2>
            <p>
              These terms are governed by the laws of Thailand. Any dispute will be resolved in the courts
              of Ayutthaya Province.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">9. Contact</h2>
            <p>
              UNIT 2 Co-working Space &amp; Hostel — <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}

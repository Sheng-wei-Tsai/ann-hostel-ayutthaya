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
  return { title: t('privacyTitle') }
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

export default async function PrivacyPage({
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
        <h1 className="font-display text-4xl md:text-5xl text-charcoal mb-2">{t('privacyTitle')}</h1>
        <p className="text-sm text-charcoal/40 mb-10">Effective: {EFFECTIVE_DATE}</p>

        <TranslationPending locale={locale} />

        <div className="prose prose-charcoal max-w-none text-charcoal/80 leading-relaxed space-y-8">

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">1. Who We Are</h2>
            <p>
              UNIT 2 Co-working Space &amp; Hostel (&ldquo;UNIT 2&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is a hostel located at
              77/5 Ho Rattanachai, Ayutthaya 13000, Thailand. Email: <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>.
            </p>
            <p className="mt-2">
              This notice applies to guests who book or enquire through our website (<em>{new URL(siteUrl()).hostname}</em>) and
              covers our obligations under Thailand&apos;s Personal Data Protection Act B.E. 2562 (PDPA) and,
              where applicable, the EU General Data Protection Regulation (GDPR).
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">2. Data We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Identity:</strong> Full name, gender.</li>
              <li><strong>Contact:</strong> Email address, phone number.</li>
              <li><strong>Travel:</strong> Country of residence, check-in and check-out dates.</li>
              <li><strong>ID verification:</strong> Last 4 digits of passport or national ID (required by Thai law for foreign guests).</li>
              <li><strong>Preferences:</strong> Marketing opt-in consent (optional).</li>
              <li><strong>Technical:</strong> IP address (rate-limiting only, not stored long-term), browser logs retained up to 30 days.</li>
            </ul>
            <p className="mt-3">
              We do <strong>not</strong> collect payment card data. Payment is cash on arrival.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">3. How We Use Your Data</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Processing and managing your booking (contractual necessity).</li>
              <li>Sending your booking confirmation and lockbox code (contractual necessity).</li>
              <li>Owner review and approval of your reservation (contractual necessity).</li>
              <li>Complying with Thai accommodation registration requirements (legal obligation).</li>
              <li>Sending marketing emails about events and offers — only if you opted in (consent; withdrawable at any time).</li>
              <li>Site analytics to improve the booking experience — only if you accepted cookies (consent).</li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">4. Retention</h2>
            <p>
              Booking records (including guest name, email, dates, and ID-last-4) are retained for <strong>5 years</strong> from
              check-out, in accordance with Thai accounting and tax law. After this period records are securely deleted.
            </p>
            <p className="mt-2">
              Magic-link tokens expire within 1 hour. Session tokens expire within 30 days. Analytics data is governed
              by Google&apos;s retention settings (we use a 14-month maximum).
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">5. Third Parties</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Resend</strong> (resend.com) — transactional email delivery. Data processed in the US under SCCs.</li>
              <li><strong>Neon</strong> (neon.tech) — PostgreSQL database hosting. Data stored in Singapore (AWS ap-southeast-1).</li>
              <li><strong>Vercel</strong> (vercel.com) — web hosting and serverless compute. Singapore region.</li>
              <li><strong>Google Analytics</strong> — site analytics, only if you accept cookies. Google LLC, US, under SCCs.</li>
            </ul>
            <p className="mt-2">We do not sell your data to any third party.</p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">6. Your Rights</h2>
            <p>Under PDPA (and GDPR where applicable) you have the right to:</p>
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li>Access a copy of your personal data.</li>
              <li>Correct inaccurate data.</li>
              <li>Request deletion (subject to legal retention requirements).</li>
              <li>Withdraw marketing consent at any time.</li>
              <li>Lodge a complaint with the Thai Personal Data Protection Committee.</li>
            </ul>
            <p className="mt-3">
              To exercise any right, email <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>.
              We respond within 30 days.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">7. Security</h2>
            <p>
              All data is encrypted in transit (TLS 1.2+) and at rest. Authentication uses short-lived signed tokens with
              single-use replay protection. We use Neon&apos;s point-in-time recovery and Vercel&apos;s infrastructure security controls.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">8. Changes</h2>
            <p>
              We may update this notice. Material changes will be announced via email to guests with confirmed bookings.
              The current version is always at this URL.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">9. Contact</h2>
            <p>
              UNIT 2 Co-working Space &amp; Hostel<br />
              77/5 Ho Rattanachai, Ayutthaya 13000, Thailand<br />
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}

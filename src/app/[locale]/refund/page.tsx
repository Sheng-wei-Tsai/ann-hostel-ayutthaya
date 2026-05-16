import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'legal' })
  return { title: t('refundTitle') }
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

export default async function RefundPage({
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
        <h1 className="font-display text-4xl md:text-5xl text-charcoal mb-2">{t('refundTitle')}</h1>
        <p className="text-sm text-charcoal/40 mb-10">Effective: {EFFECTIVE_DATE}</p>

        <TranslationPending locale={locale} />

        <div className="prose prose-charcoal max-w-none text-charcoal/80 leading-relaxed space-y-8">

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">Payment Method</h2>
            <p>
              UNIT 2 is a <strong>cash-on-arrival</strong> property. No online payment is taken at any stage of
              the booking process. Because no charge is made upfront, there is no refund to process.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">Cancellation Before Check-In</h2>
            <p>
              If you need to cancel a confirmed booking, please contact us as early as possible:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 mt-2">
              <li>
                <strong>More than 48 hours before check-in:</strong> No charge. We will release your beds and
                send a cancellation confirmation by email.
              </li>
              <li>
                <strong>Less than 48 hours before check-in:</strong> We appreciate you notifying us as a courtesy.
                Because no payment was taken, there is no financial penalty — but late cancellations affect a small
                hostel significantly. We may consider your history when reviewing future requests.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">Owner Rejection</h2>
            <p>
              If the owner declines your booking request, you will be notified by email. No charge is ever made
              for rejected bookings.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">Disputes</h2>
            <p>
              If you have a concern about your booking or stay, please contact us directly first:
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline ml-1">{CONTACT_EMAIL}</a>.
              We will do our best to resolve any issue promptly and fairly.
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}

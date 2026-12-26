import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'legal' })
  return { title: t('cookiesTitle') }
}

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

export default async function CookiesPage({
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
        <h1 className="font-display text-4xl md:text-5xl text-charcoal mb-2">{t('cookiesTitle')}</h1>
        <p className="text-sm text-charcoal/40 mb-10">Effective: {EFFECTIVE_DATE}</p>

        <TranslationPending locale={locale} />

        <div className="prose prose-charcoal max-w-none text-charcoal/80 leading-relaxed space-y-8">

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">What Are Cookies</h2>
            <p>
              Cookies are small text files stored on your device by your browser. They help websites remember
              your preferences and how you interact with the site.
            </p>
          </section>

          <section>
            <h2 id="cookie-table-heading" className="font-display text-xl text-charcoal mb-3">Cookies We Use</h2>

            <div role="region" aria-labelledby="cookie-table-heading" tabIndex={0} className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-brown">
              <table className="w-full text-sm border-collapse mt-2">
                <thead>
                  <tr className="border-b border-charcoal/10">
                    <th className="text-left py-2 pr-4 font-semibold">Name</th>
                    <th className="text-left py-2 pr-4 font-semibold">Type</th>
                    <th className="text-left py-2 pr-4 font-semibold">Purpose</th>
                    <th className="text-left py-2 font-semibold">Expires</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/5">
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-xs">unit2_admin_token</td>
                    <td className="py-2.5 pr-4">Essential</td>
                    <td className="py-2.5 pr-4">Admin authentication session</td>
                    <td className="py-2.5">24 hours</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-xs">unit2_guest_token</td>
                    <td className="py-2.5 pr-4">Essential</td>
                    <td className="py-2.5 pr-4">Guest account session after magic-link login</td>
                    <td className="py-2.5">30 days</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-xs">cookie_consent</td>
                    <td className="py-2.5 pr-4">Essential</td>
                    <td className="py-2.5 pr-4">Stores your cookie preference (accepted / rejected)</td>
                    <td className="py-2.5">1 year</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono text-xs">_ga, _ga_*</td>
                    <td className="py-2.5 pr-4">Analytics</td>
                    <td className="py-2.5 pr-4">Google Analytics — tracks page visits and booking funnel (only if accepted)</td>
                    <td className="py-2.5">Up to 2 years</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">Your Choices</h2>
            <p>
              You can change your cookie preference at any time by clearing your browser cookies and
              revisiting the site — the consent banner will reappear.
            </p>
            <p className="mt-2">
              Essential cookies (session and consent) cannot be disabled as the site would not function
              without them. Analytics cookies require your consent and are never loaded without it.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl text-charcoal mb-3">Third-Party Cookies</h2>
            <p>
              Google Analytics cookies (<code>_ga</code>) are set by Google LLC. Google&apos;s privacy
              policy applies: <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-gold underline">policies.google.com/privacy</a>.
              We configure Google Analytics with IP anonymisation enabled.
            </p>
          </section>

        </div>
      </div>
    </main>
  )
}

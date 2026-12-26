import { hostel } from '@/lib/hostel'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'faq' })
  return { title: t('title') }
}

const FAQ_KEYS = ['checkin', 'mixed', 'bathroom', 'coworking', 'cancel', 'tours'] as const

function FaqContent() {
  const t = useTranslations('faq')

  return (
    <main className="min-h-[100dvh] bg-cream">
      {/* Header */}
      <section className="bg-charcoal relative overflow-hidden">
        {/* Subtle background texture */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none" aria-hidden="true">
          <svg viewBox="0 0 800 300" className="absolute bottom-0 right-0 w-2/3 h-full" fill="currentColor">
            <circle cx="600" cy="200" r="300" />
          </svg>
        </div>

        <div className="relative max-w-3xl mx-auto px-5 pt-24 pb-12 sm:pt-28 sm:pb-20">
          <RevealOnScroll>
            <p className="eyebrow text-gold/50 mb-4 sm:mb-5">FAQ</p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-cream leading-tight mb-4 text-balance">
              {t('title')}
            </h1>
            <p className="font-body text-cream/45 text-base max-w-lg">
              {t('subtitle')}
            </p>
          </RevealOnScroll>
        </div>
      </section>

      {/* FAQ list */}
      <section className="max-w-3xl mx-auto px-5 py-12 sm:py-16">
        <Accordion type="single" collapsible className="w-full space-y-0">
          {FAQ_KEYS.map((key, i) => (
            <RevealOnScroll key={key} delay={i * 45}>
              <AccordionItem
                value={key}
                className="border-b border-sand/60 group"
              >
                <AccordionTrigger className="py-5 sm:py-7 hover:no-underline text-left gap-4 sm:gap-6 [&[data-state=open]]:text-brown">
                  <span className="flex items-baseline gap-4 sm:gap-5 min-w-0">
                    <span className="font-display text-sm text-gold/40 tabular-nums shrink-0 group-data-[state=open]:text-gold/70 transition-colors">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display text-lg sm:text-xl text-charcoal group-data-[state=open]:text-brown transition-colors leading-snug text-balance">
                      {t(`items.${key}.q`)}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pl-10 sm:pl-11 pb-5 sm:pb-7">
                  <p className="font-body text-base text-charcoal/60 leading-relaxed">
                    {t(`items.${key}.a`, { checkInTime: hostel.checkIn, checkOutTime: hostel.checkOut })}
                  </p>
                </AccordionContent>
              </AccordionItem>
            </RevealOnScroll>
          ))}
        </Accordion>

        {/* Bottom CTA */}
        <RevealOnScroll delay={FAQ_KEYS.length * 45}>
          <div className="mt-12 sm:mt-16 text-center">
            <p className="font-body text-charcoal/45 text-sm mb-4">Still have questions?</p>
            <a
              href={hostel.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-body font-medium"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                <path d="M12 0C5.373 0 0 5.373 0 12c0 2.127.558 4.126 1.534 5.857L.057 23.43a.5.5 0 0 0 .614.614l5.573-1.477A11.943 11.943 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.784 9.784 0 0 1-5.031-1.387l-.36-.214-3.733.989.993-3.629-.236-.374A9.784 9.784 0 0 1 2.182 12C2.182 6.562 6.562 2.182 12 2.182S21.818 6.562 21.818 12 17.438 21.818 12 21.818z"/>
              </svg>
              Message us on WhatsApp
            </a>
          </div>
        </RevealOnScroll>
      </section>
    </main>
  )
}

export default function FaqPage() {
  return <FaqContent />
}

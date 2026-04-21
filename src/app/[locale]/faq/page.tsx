import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'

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
    <main className="min-h-screen bg-cream">
      <div className="max-w-3xl mx-auto px-5 py-16">
        <header className="text-center mb-12">
          <h1 className="font-display text-4xl md:text-5xl text-brown mb-4">{t('title')}</h1>
        </header>

        <Accordion type="single" collapsible className="w-full">
          {FAQ_KEYS.map((key) => (
            <AccordionItem key={key} value={key}>
              <AccordionTrigger className="text-base">
                {t(`items.${key}.q`)}
              </AccordionTrigger>
              <AccordionContent>{t(`items.${key}.a`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </main>
  )
}

export default function FaqPage() {
  return <FaqContent />
}

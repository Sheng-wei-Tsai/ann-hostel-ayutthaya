import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Wifi, Monitor, Coffee, Volume2, Wind } from 'lucide-react'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { COMMON_PHOTOS } from '@/lib/photos'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'coworking' })
  return { title: t('title') }
}

const FEATURE_ICONS: Record<string, React.ReactNode> = {
  wifi:   <Wifi size={20} />,
  desk:   <Monitor size={20} />,
  coffee: <Coffee size={20} />,
  quiet:  <Volume2 size={20} />,
  ac:     <Wind size={20} />,
}

function CoworkingContent() {
  const t = useTranslations('coworking')

  const features = Object.keys(FEATURE_ICONS) as Array<keyof typeof FEATURE_ICONS>

  return (
    <main className="min-h-screen bg-cream">
      {/* Hero banner */}
      <div className="bg-charcoal/5 border-b border-sand py-20 px-5 text-center">
        <h1 className="font-display text-4xl md:text-5xl text-brown mb-4">{t('title')}</h1>
        <p className="font-body text-charcoal/60 text-lg">{t('hours')}</p>
        <p className="font-body text-charcoal/50 text-sm mt-1">{t('closed')}</p>
      </div>

      <div className="max-w-content mx-auto px-5 py-16 space-y-16">

        {/* Features — photo left, grid right on desktop */}
        <section className="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center">
          {/* Photo */}
          <div className="hidden lg:block relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-card">
            <Image
              src={COMMON_PHOTOS.lockers}
              alt="UNIT 2 Co-working space"
              fill
              sizes="50vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal/20 to-transparent" />
          </div>

          {/* Feature cards */}
          <div className="grid sm:grid-cols-2 gap-4">
            {features.map((key) => (
              <div
                key={key}
                className="flex items-center gap-3 p-5 rounded-2xl bg-white border border-sand/50 shadow-card"
              >
                <span className="text-celadon shrink-0">{FEATURE_ICONS[key]}</span>
                <span className="text-sm font-body font-medium text-charcoal">
                  {t(`features.${key}`)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <KranokDivider />

        {/* Contact CTA */}
        <section className="text-center">
          <p className="font-body text-charcoal/60 mb-6">
            Questions? WhatsApp us at{' '}
            <a
              href="https://wa.me/66990022486"
              target="_blank"
              rel="noopener noreferrer"
              className="text-terracotta hover:underline font-medium"
            >
              +66 990022486
            </a>
          </p>
        </section>
      </div>
    </main>
  )
}

export default function CoworkingPage() {
  return <CoworkingContent />
}

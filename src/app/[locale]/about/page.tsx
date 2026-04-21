import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { Phone, Mail, Instagram } from 'lucide-react'
import { KranokDivider } from '@/components/brand/KranokDivider'
import { COMMON_PHOTOS, ROOM_PHOTOS } from '@/lib/photos'
import { Link } from '@/lib/i18n'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'about' })
  return { title: t('title') }
}

function AboutContent() {
  const t = useTranslations('about')

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-content mx-auto px-5 py-16 space-y-12">
        <header className="text-center max-w-2xl mx-auto">
          <h1 className="font-display text-4xl md:text-5xl text-brown mb-6">{t('title')}</h1>
        </header>

        {/* Story — text left, photo right on desktop */}
        <section className="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center">
          <div>
            <h2 className="font-display text-2xl text-brown mb-4">{t('storyTitle')}</h2>
            <p className="font-body text-charcoal/70 leading-relaxed text-base">{t('story')}</p>
          </div>
          <div className="hidden lg:block relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-card">
            <Image
              src={COMMON_PHOTOS.exteriorHero}
              alt="UNIT 2 Hostel exterior"
              fill
              sizes="50vw"
              className="object-cover"
            />
          </div>
        </section>

        <KranokDivider />

        {/* Self check-in — photo left, text right on desktop */}
        <section className="lg:grid lg:grid-cols-2 lg:gap-12 lg:items-center">
          <div className="hidden lg:block relative aspect-[4/3] rounded-2xl overflow-hidden bg-sand shadow-card">
            <Image
              src={COMMON_PHOTOS.selfCheckinKeys}
              alt="Self check-in key lockbox"
              fill
              sizes="50vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="font-display text-2xl text-brown mb-4">{t('selfCheckinTitle')}</h2>
            <p className="font-body text-charcoal/70 leading-relaxed">{t('selfCheckinText')}</p>
            <Link
              href="/self-checkin"
              className="mt-4 inline-block text-sm font-body font-medium text-terracotta hover:underline"
            >
              {t('selfCheckinLink')} →
            </Link>
          </div>
        </section>

        <KranokDivider />

        {/* Contact */}
        <section className="max-w-md mx-auto">
          <h2 className="font-display text-2xl text-brown mb-6 text-center">{t('contact.title')}</h2>
          <div className="space-y-4">
            <a
              href={`tel:${t('contact.phone')}`}
              className="flex items-center gap-3 p-4 rounded-xl bg-white border border-sand/50 shadow-card hover:shadow-float transition-shadow group"
            >
              <Phone size={18} className="text-celadon shrink-0" />
              <span className="font-body text-charcoal group-hover:text-brown transition-colors">
                {t('contact.phone')}
              </span>
            </a>
            <a
              href={`mailto:${t('contact.email')}`}
              className="flex items-center gap-3 p-4 rounded-xl bg-white border border-sand/50 shadow-card hover:shadow-float transition-shadow group"
            >
              <Mail size={18} className="text-celadon shrink-0" />
              <span className="font-body text-charcoal group-hover:text-brown transition-colors">
                {t('contact.email')}
              </span>
            </a>
            <a
              href="https://www.instagram.com/unit2hostel.ayutthaya"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 rounded-xl bg-white border border-sand/50 shadow-card hover:shadow-float transition-shadow group"
            >
              <Instagram size={18} className="text-celadon shrink-0" />
              <span className="font-body text-charcoal group-hover:text-brown transition-colors">
                {t('contact.instagram')}
              </span>
            </a>
          </div>
        </section>
      </div>
    </main>
  )
}

export default function AboutPage() {
  return <AboutContent />
}

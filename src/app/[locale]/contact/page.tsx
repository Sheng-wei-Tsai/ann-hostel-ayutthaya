import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import { MessageCircle, MessageSquare, Instagram, Mail, Facebook, MapPin, Clock, ArrowUpRight } from 'lucide-react'
import { RevealOnScroll } from '@/components/ui/reveal-on-scroll'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'contact' })
  return { title: t('title') }
}

function ContactContent() {
  const t = useTranslations('contact')

  const channels = [
    {
      key: 'whatsapp',
      Icon: MessageCircle,
      href: 'https://wa.me/66990022486',
      label: t('whatsapp'),
      value: '+66 990 022 486',
      note: 'Fastest response',
      external: true,
      accent: 'group-hover:text-gold',
    },
    {
      key: 'line',
      Icon: MessageSquare,
      href: 'https://line.me/R/ti/p/@536nhgtd',
      label: t('line'),
      value: '@536nhgtd',
      note: 'Quick replies',
      external: true,
      accent: 'group-hover:text-celadon',
    },
    {
      key: 'facebook',
      Icon: Facebook,
      href: 'https://www.facebook.com/61586497850461',
      label: t('facebook'),
      value: 'Unit2 Hostel Ayutthaya',
      note: 'Updates & photos',
      external: true,
      accent: 'group-hover:text-gold',
    },
    {
      key: 'instagram',
      Icon: Instagram,
      href: 'https://www.instagram.com/unit2hostel.ayutthaya',
      label: t('instagram'),
      value: '@unit2hostel.ayutthaya',
      note: 'Photos & stories',
      external: true,
      accent: 'group-hover:text-terracotta',
    },
    {
      key: 'email',
      Icon: Mail,
      href: 'mailto:unittwo.ayu@gmail.com',
      label: t('email'),
      value: 'unittwo.ayu@gmail.com',
      note: 'Bookings & inquiries',
      external: false,
      accent: 'group-hover:text-celadon',
    },
  ]

  return (
    <main className="min-h-[100dvh] bg-charcoal">
      {/* Temple silhouette watermark */}
      <div className="absolute inset-x-0 top-0 h-[60vh] overflow-hidden pointer-events-none opacity-[0.04]" aria-hidden="true">
        <svg viewBox="0 0 1440 500" className="absolute bottom-0 w-full" fill="currentColor" preserveAspectRatio="xMidYMax slice">
          <path d="M0,500 L0,340 Q80,260 160,310 Q200,340 240,280 L260,180 L280,280 Q320,340 360,310 Q400,280 420,230 L440,130 L460,230 Q480,280 520,260 Q560,240 580,200 L600,120 L620,200 Q640,240 680,220 Q720,200 740,170 L760,90 L780,170 Q800,200 840,180 Q880,160 900,140 L920,70 L940,140 Q960,180 1000,160 Q1040,140 1060,120 L1080,50 L1100,120 Q1120,160 1160,140 Q1200,120 1220,140 L1240,180 Q1260,220 1300,200 Q1340,180 1360,200 L1380,240 Q1410,280 1440,260 L1440,500 Z" />
        </svg>
      </div>

      {/* Header */}
      <div className="relative max-w-content mx-auto px-5 pt-28 pb-20">
        <RevealOnScroll>
          <p className="eyebrow text-gold/50 mb-5">UNIT 2 · AYUTTHAYA</p>
          <h1 className="font-display text-5xl md:text-7xl text-cream leading-tight mb-4 text-balance">
            {t('title')}
          </h1>
          <p className="font-body text-cream/45 text-lg max-w-md">
            {t('subtitle')}
          </p>
        </RevealOnScroll>
      </div>

      {/* Channel cards */}
      <div className="relative max-w-content mx-auto px-5 pb-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {channels.map(({ key, Icon, href, label, value, note, external, accent }, i) => (
            <RevealOnScroll key={key} delay={i * 80}>
              <a
                href={href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noopener noreferrer' : undefined}
                className="group relative block rounded-2xl border border-cream/[0.08] bg-cream/[0.04] p-7 hover:bg-cream/[0.08] hover:border-gold/30 transition-all duration-base overflow-hidden"
              >
                {/* Background glow on hover */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-slow pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 100%, rgba(200,155,74,0.06) 0%, transparent 70%)' }} />

                <div className="relative">
                  <div className="flex items-start justify-between mb-8">
                    <Icon size={24} className={`text-cream/30 transition-colors duration-fast ${accent}`} strokeWidth={1.5} />
                    <ArrowUpRight size={14} className="text-cream/20 group-hover:text-gold/50 transition-colors duration-fast" />
                  </div>

                  <p className="eyebrow text-cream/30 mb-2">{label}</p>
                  <p className="font-body font-medium text-cream/80 group-hover:text-cream transition-colors duration-fast mb-3 truncate">
                    {value}
                  </p>
                  <p className="text-xs font-body text-cream/25 group-hover:text-cream/40 transition-colors duration-fast">
                    {note}
                  </p>

                  {/* Bottom gold line — expands on hover */}
                  <div className="mt-6 h-px bg-gradient-to-r from-gold/0 via-gold/20 to-gold/0 scale-x-0 group-hover:scale-x-100 transition-transform duration-slow origin-left" />
                </div>
              </a>
            </RevealOnScroll>
          ))}
        </div>
      </div>

      {/* Address strip */}
      <RevealOnScroll>
        <div className="border-t border-cream/[0.07] mx-5">
          <div className="max-w-content mx-auto py-10 flex flex-col sm:flex-row items-start sm:items-center gap-8">
            <div className="flex items-start gap-3 text-cream/50">
              <MapPin size={15} className="text-gold/50 shrink-0 mt-0.5" />
              <div>
                <p className="eyebrow text-cream/30 mb-1">{t('addressLabel')}</p>
                <p className="text-sm font-body">{t('address')}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 text-cream/50">
              <Clock size={15} className="text-gold/50 shrink-0 mt-0.5" />
              <div>
                <p className="eyebrow text-cream/30 mb-1">{t('hoursLabel')}</p>
                <p className="text-sm font-body">{t('hours')}</p>
              </div>
            </div>
          </div>
        </div>
      </RevealOnScroll>
    </main>
  )
}

export default function ContactPage() {
  return <ContactContent />
}

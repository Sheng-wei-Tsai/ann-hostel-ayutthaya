import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { useTranslations } from 'next-intl'
import { MessageCircle, Instagram, Mail, Facebook } from 'lucide-react'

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

  const contacts = [
    {
      key: 'whatsapp',
      icon: <MessageCircle size={20} />,
      href: 'https://wa.me/66990022486',
      label: t('whatsapp'),
      sublabel: '+66 990022486',
      external: true,
    },
    {
      key: 'instagram',
      icon: <Instagram size={20} />,
      href: 'https://www.instagram.com/unit2hostel.ayutthaya',
      label: t('instagram'),
      sublabel: '@unit2hostel.ayutthaya',
      external: true,
    },
    {
      key: 'email',
      icon: <Mail size={20} />,
      href: 'mailto:unittwo.ayu@gmail.com',
      label: t('email'),
      sublabel: 'unittwo.ayu@gmail.com',
      external: false,
    },
  ]

  return (
    <main className="min-h-screen bg-cream">
      <div className="max-w-lg mx-auto px-5 py-16">
        <header className="text-center mb-12">
          <h1 className="font-display text-4xl text-brown mb-3">{t('title')}</h1>
          <p className="font-body text-charcoal/60">{t('subtitle')}</p>
        </header>

        <div className="space-y-3">
          {contacts.map(({ key, icon, href, label, sublabel, external }) => (
            <a
              key={key}
              href={href}
              target={external ? '_blank' : undefined}
              rel={external ? 'noopener noreferrer' : undefined}
              className="flex items-center gap-4 p-5 rounded-2xl bg-white border border-sand/50 shadow-card hover:shadow-float transition-shadow group"
            >
              <span className="text-celadon shrink-0 group-hover:text-terracotta transition-colors">
                {icon}
              </span>
              <div className="min-w-0">
                <p className="font-body font-medium text-charcoal group-hover:text-brown transition-colors">
                  {label}
                </p>
                <p className="text-sm font-body text-charcoal/50 truncate">{sublabel}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </main>
  )
}

export default function ContactPage() {
  return <ContactContent />
}

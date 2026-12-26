'use client'

// Client component on purpose. Server-rendered elements this large are streamed as
// lazy chunks, and React can mis-hydrate (#418) a host element with a lazy child.

import { hostel, hostelValues } from '@/lib/hostel'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { MapPin, Phone, Mail, Clock, MessageCircle, MessageSquare } from 'lucide-react'
import { Logo } from '@/components/brand/Logo'
import { SocialLinks } from '@/components/layout/SocialLinks'
import { stayNav, visitNav } from '@/lib/nav'
import { bangkokDate } from '@/lib/stay-window'

interface SiteFooterProps {
  locale: string
}

interface FooterColumnProps {
  headerId: string
  heading: string
  children: React.ReactNode
}

function FooterColumn({ headerId, heading, children }: FooterColumnProps) {
  return (
    <nav aria-labelledby={headerId}>
      <h2
        id={headerId}
        className="text-xs uppercase tracking-widest text-cream/85 mb-4 font-body font-semibold"
      >
        {heading}
      </h2>
      {children}
    </nav>
  )
}

export function SiteFooter({ locale }: SiteFooterProps) {
  const tn = useTranslations('nav')
  const tf = useTranslations('footer')

  const year = bangkokDate().slice(0, 4)

  const socialLabels: Record<string, string> = {
    socialInstagram: tn('socialInstagram'),
    socialWhatsapp: tn('socialWhatsapp'),
    socialEmail: tn('socialEmail'),
    socialPhone: tn('socialPhone'),
  }

  return (
    <footer
      role="contentinfo"
      className="bg-charcoal text-cream/80 mt-20"
    >
      {/* Warm golden gradient rule — bridges cream page into brown footer */}
      <div className="h-px bg-linear-to-r from-transparent via-gold/45 to-transparent" />
      <div className="max-w-content mx-auto px-5 pt-14 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">

          {/* Column 1 — Brand */}
          <div>
            <Link
              href={`/${locale}`}
              aria-label={tn('homeLabel', { hostelName: hostel.name })}
              className="flex items-center gap-2.5 mb-3 w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 rounded-lg"
            >
              <Logo className="w-16 h-16" variant="light" />
            </Link>
            <p className="text-sm leading-relaxed text-cream/85 mb-5 max-w-[22ch]">
              {tf('tagline')}
            </p>
            <SocialLinks tone="light" labels={socialLabels} />
          </div>

          {/* Column 2 — Stay */}
          <FooterColumn headerId="footer-stay" heading={tf('stay')}>
            <ul className="space-y-2.5 text-sm">
              {stayNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={`/${locale}${item.href}`}
                    className="text-cream/85 hover:text-cream transition-colors underline-offset-4 underline decoration-gold/0 hover:decoration-gold/60"
                  >
                    {tf(item.labelKey as Parameters<typeof tf>[0])}
                  </Link>
                </li>
              ))}
            </ul>
          </FooterColumn>

          {/* Column 3 — Visit */}
          <FooterColumn headerId="footer-visit" heading={tf('visit')}>
            <ul className="space-y-2.5 text-sm">
              {visitNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={`/${locale}${item.href}`}
                    className="text-cream/85 hover:text-cream transition-colors underline-offset-4 underline decoration-gold/0 hover:decoration-gold/60"
                  >
                    {tf(item.labelKey as Parameters<typeof tf>[0])}
                  </Link>
                </li>
              ))}
            </ul>
          </FooterColumn>

          {/* Column 4 — Reach Us */}
          <div>
            <h2
              id="footer-reach"
              className="text-xs uppercase tracking-widest text-cream/85 mb-4 font-body font-semibold"
            >
              {tf('reachUs')}
            </h2>
            <address className="not-italic text-sm space-y-3 text-cream/85">
              <p className="flex gap-2">
                <MapPin size={15} className="text-gold shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <span className="block text-cream/80 font-medium">{tf('soi', { hostelName: hostel.name })}</span>
                  <span className="block text-cream/85">{tf('address', hostelValues(locale))}</span>
                </span>
              </p>
              <a
                href={hostel.tel}
                className="flex items-center gap-2 hover:text-cream transition-colors group"
              >
                <Phone size={15} className="text-gold group-hover:text-cream shrink-0" aria-hidden="true" />
                {hostel.phone}
              </a>
              <a
                href={hostel.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-cream transition-colors group"
              >
                <MessageCircle size={15} className="text-gold shrink-0" aria-hidden="true" />
                WhatsApp
              </a>
              <a
                href="https://line.me/R/ti/p/@536nhgtd"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-cream transition-colors group"
              >
                <MessageSquare size={15} className="text-gold shrink-0" aria-hidden="true" />
                LINE · @536nhgtd
              </a>
              <a
                href="mailto:unittwo.ayu@gmail.com"
                className="flex items-center gap-2 hover:text-cream transition-colors group"
              >
                <Mail size={15} className="text-gold shrink-0" aria-hidden="true" />
                unittwo.ayu@gmail.com
              </a>
              <p className="flex items-start gap-2 text-cream/85 text-xs">
                <Clock size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
                {tf('openHours')}
              </p>
            </address>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-cream/10 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-cream/85">
          <p>{tf('copyright', { year, hostelName: hostel.name })}</p>
          <div className="flex flex-wrap gap-4 items-center justify-center">
            <Link href={`/${locale}/faq`} className="hover:text-cream transition-colors">
              {tf('faq')}
            </Link>
            <Link href={`/${locale}/contact`} className="hover:text-cream transition-colors">
              {tf('contact')}
            </Link>
            <Link href={`/${locale}/privacy`} className="hover:text-cream transition-colors">
              {tf('privacy')}
            </Link>
            <Link href={`/${locale}/terms`} className="hover:text-cream transition-colors">
              {tf('terms')}
            </Link>
            <Link href={`/${locale}/cookies`} className="hover:text-cream transition-colors">
              {tf('cookies')}
            </Link>
            <Link href={`/${locale}/refund`} className="hover:text-cream transition-colors">
              {tf('refund')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

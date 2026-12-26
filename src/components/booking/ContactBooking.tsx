'use client'

// Shown at /book while online booking is off.

import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { MessageCircle, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { stayFromParams, whatsappBookingUrl } from '@/lib/contact-booking'
import { hostel } from '@/lib/hostel'

export function ContactBooking() {
  const t = useTranslations('book.contact')
  const tGuest = useTranslations('book.guest')
  const searchParams = useSearchParams()
  const stay = stayFromParams(searchParams.get('from'), searchParams.get('to'))
  const message = stay ? t('messageWithDates', stay) : t('message')

  return (
    <main className="min-h-[100dvh] bg-cream pb-16">
      <div className="max-w-content mx-auto px-5 sm:px-6 lg:px-10 pt-7 sm:pt-10 lg:pt-20">
        <div className="max-w-2xl space-y-8">
          <header>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-charcoal/90 mb-3 sm:mb-4">
              unit 2 · ayutthaya
            </p>
            <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-brown leading-tight tracking-tight text-balance">
              {t('title')}
            </h1>
          </header>

          <p className="font-body text-base text-charcoal/90 leading-relaxed">{t('body')}</p>

          {stay && (
            <div className="border-y border-charcoal/10 py-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <span className="font-body text-sm text-charcoal/90">{t('yourDates')}</span>
              <span className="font-mono text-sm text-brown">{stay.from} → {stay.to}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <a href={whatsappBookingUrl(message)} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                {t('whatsapp')}
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <a href={hostel.tel}>
                <Phone size={18} strokeWidth={1.5} aria-hidden="true" />
                {t('call', { hostelPhone: hostel.phone })}
              </a>
            </Button>
          </div>

          <div className="pt-6 border-t border-charcoal/10 space-y-3 font-body text-sm text-charcoal/90 leading-relaxed">
            <p>{t('notConfirmed')}</p>
            <p>{tGuest('cashNote')}</p>
          </div>
        </div>
      </div>
    </main>
  )
}

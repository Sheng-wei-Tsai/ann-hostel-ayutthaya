'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'

export function HeroBookCta() {
  const t = useTranslations('home.hero')
  const locale = useLocale()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const threshold = window.innerHeight * 0.15
    function onScroll() {
      setVisible(window.scrollY > threshold)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      className={cn(
        'fixed z-40 transition-all duration-300',
        // Offset above the iOS home indicator via the position, not inflated padding.
        'right-4 md:right-8',
        'bottom-[calc(1.25rem+env(safe-area-inset-bottom))] md:bottom-[calc(2rem+env(safe-area-inset-bottom))]',
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none',
      )}
      aria-hidden={!visible}
      // @ts-expect-error — `inert` is a valid HTML attribute, types lag the spec
      inert={!visible ? '' : undefined}
    >
      <Link
        href={`/${locale}/book`}
        className={cn(
          'group relative inline-flex items-center gap-3.5 sm:gap-4',
          'bg-brown text-cream rounded-full pl-4 pr-5 py-3 sm:pl-5 sm:pr-6 sm:py-3.5',
          'shadow-float hover:bg-charcoal transition-colors duration-200',
          'active:scale-[0.97]',
        )}
      >
        {/* Mascot — Thai elephant, trunk raised (good luck), bobs on hover */}
        <svg
          viewBox="0 0 36 30"
          className="elephant-mascot h-8 w-9 shrink-0 text-cream"
          aria-hidden="true"
          fill="currentColor"
        >
          {/* body */}
          <ellipse cx="14" cy="17" rx="11" ry="8.5" />
          {/* legs */}
          <rect x="6.5" y="22" width="4" height="7" rx="2" />
          <rect x="16.5" y="22" width="4" height="7" rx="2" />
          {/* tail */}
          <path d="M3.5 14.5 q-2.5 1.5 -1.5 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          {/* head */}
          <circle cx="25.5" cy="12.5" r="7" />
          {/* trunk — curls forward and up */}
          <path
            d="M31 16.5 C33.5 18.5 35 16.5 34.5 13"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* ear */}
          <circle cx="23" cy="12" r="4" className="fill-brown/40 group-hover:fill-charcoal/40 transition-colors duration-200" />
          {/* eye */}
          <circle cx="28.5" cy="10.5" r="1" className="fill-brown group-hover:fill-charcoal transition-colors duration-200" />
        </svg>

        <span className="flex flex-col items-start leading-none gap-1">
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/65">
            350 THB · night
          </span>
          <span className="font-display text-base lowercase tracking-tight">
            {t('bookNow')}
          </span>
        </span>

        <span aria-hidden className="font-mono text-base text-cream/70 transition-transform duration-200 group-hover:translate-x-1">
          →
        </span>
      </Link>
    </div>
  )
}

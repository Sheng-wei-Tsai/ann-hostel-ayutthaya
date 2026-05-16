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
        'fixed bottom-6 right-5 z-40 transition-all duration-300',
        'md:bottom-8 md:right-8',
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
          'group relative inline-flex items-center gap-5',
          'bg-brown text-cream px-6 py-4',
          'hover:bg-charcoal transition-colors duration-200',
        )}
      >
        <span className="flex h-1.5 w-1.5 shrink-0">
          <span className="absolute inline-flex h-1.5 w-1.5 rounded-full bg-cream/50 availability-pulse" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-cream" />
        </span>

        <span className="flex flex-col items-start leading-none gap-1">
          <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-cream/55">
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

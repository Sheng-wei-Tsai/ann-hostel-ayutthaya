'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Logo } from '@/components/brand/Logo'
import { NavDesktop } from '@/components/layout/NavDesktop'
import { NavMobile } from '@/components/layout/NavMobile'
import { LocaleSwitcher } from '@/components/layout/LocaleSwitcher'
import { NavAvailabilityDot } from '@/components/layout/NavAvailabilityDot'

interface SiteNavProps {
  locale: string
  guestSession?: { accountId: number; email: string } | null
}

export function SiteNav({ locale, guestSession }: SiteNavProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  // Home page gets transparent-on-top treatment; all other pages are always solid.
  const isHome = pathname === `/${locale}` || pathname === `/${locale}/`
  // Initialize to solid on non-home pages so the first paint is correct (no flash).
  const [scrolled, setScrolled] = useState(!isHome)

  useEffect(() => {
    if (!isHome) {
      setScrolled(true)
      return
    }
    function onScroll() {
      setScrolled(window.scrollY > 24)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [isHome])

  return (
    <header
      className={cn(
        'fixed top-0 inset-x-0 z-50 transition-all duration-base',
        scrolled
          ? 'bg-cream/92 backdrop-blur-md border-b border-sand/60 shadow-card'
          : 'bg-transparent border-b border-transparent'
      )}
    >
      <nav
        className="max-w-content mx-auto flex items-center justify-between px-5 h-16 lg:h-20"
        aria-label="Primary"
      >
        {/* Brand */}
        <Link
          href={`/${locale}`}
          aria-label={t('homeLabel')}
          className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 rounded-lg"
        >
          <Logo className="w-10 h-10 lg:w-12 lg:h-12 rounded-sm overflow-hidden" />
        </Link>

        {/* Desktop nav — hidden on mobile */}
        <div className="hidden lg:block">
          <NavDesktop locale={locale} />
        </div>

        {/* Desktop right cluster */}
        <div className="hidden lg:flex items-center gap-3">
          <LocaleSwitcher locale={locale} tone={scrolled ? 'dark' : 'light'} label={t('selectLanguage')} />

          {guestSession ? (
            <Link
              href={`/${locale}/guest/profile`}
              aria-label={t('myProfile')}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-brown text-cream text-xs font-body font-bold uppercase hover:bg-brown/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              {guestSession.email.charAt(0).toUpperCase()}
            </Link>
          ) : (
            <Link
              href={`/${locale}/guest/login`}
              className={cn(
                'text-sm font-body transition-colors duration-fast',
                scrolled ? 'text-charcoal/60 hover:text-brown' : 'text-cream/80 hover:text-cream'
              )}
            >
              {t('signIn')}
            </Link>
          )}

          <div className="relative">
            <Link
              href={`/${locale}/book`}
              className="btn-primary rounded-full px-5 py-2 text-sm font-body font-medium"
            >
              {t('bookNow')}
            </Link>
            <Suspense fallback={null}>
              <NavAvailabilityDot />
            </Suspense>
          </div>
        </div>

        {/* Mobile hamburger — hidden on desktop */}
        <div className="lg:hidden">
          <NavMobile locale={locale} guestSession={guestSession} />
        </div>
      </nav>
    </header>
  )
}

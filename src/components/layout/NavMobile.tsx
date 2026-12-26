'use client'

import { hostel } from '@/lib/hostel'
import { Suspense, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryNav, roomsMenu, isActiveRoute } from '@/lib/nav'
import { Logo } from '@/components/brand/Logo'
import { SocialLinks } from '@/components/layout/SocialLinks'
import { LocaleSwitcher } from '@/components/layout/LocaleSwitcher'
import { NavAvailabilityDot } from '@/components/layout/NavAvailabilityDot'
import { WatMahathatSilhouette } from '@/components/brand/WatMahathatSilhouette'
import { LotusBreak } from '@/components/brand/LotusBreak'

interface NavMobileProps {
  locale: string
  guestSession?: { accountId: number; email: string } | null
  scrolled?: boolean
}

type NavKey =
  | 'home' | 'rooms' | 'planAround' | 'tours' | 'events'
  | 'location' | 'about' | 'selfCheckin'

interface MenuSection {
  key: NavKey
  href?: string
  labelKey: NavKey
  children?: { href: string; labelKey: string }[]
}

const sections: MenuSection[] = [
  { key: 'home', href: '/', labelKey: 'home' },
  { key: 'rooms', labelKey: 'rooms', children: roomsMenu },
  ...primaryNav.map((n) => ({
    key: n.labelKey as NavKey,
    href: n.href,
    labelKey: n.labelKey as NavKey,
  })),
  { key: 'selfCheckin', href: '/self-checkin', labelKey: 'selfCheckin' },
]

export function NavMobile({ locale, guestSession, scrolled = true }: NavMobileProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const socialLabels: Record<string, string> = {
    socialInstagram: t('socialInstagram'),
    socialWhatsapp: t('socialWhatsapp'),
    socialEmail: t('socialEmail'),
    socialPhone: t('socialPhone'),
  }

  const isRoomsActive =
    isActiveRoute(pathname, '/rooms/male-dorm') ||
    isActiveRoute(pathname, '/rooms/female-dorm')

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={open ? t('closeMenu') : t('openMenu')}
          data-open={open}
          className={cn(
            'hamburger-trigger relative rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 transition-colors duration-fast',
            scrolled ? 'text-brown' : 'text-cream/90 hover:text-cream'
          )}
        >
          <span className="bar bar-1" aria-hidden="true" />
          <span className="bar bar-2" aria-hidden="true" />
          <span className="bar bar-3" aria-hidden="true" />
          {!open && (
            <Suspense fallback={null}>
              <NavAvailabilityDot />
            </Suspense>
          )}
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            'fixed inset-0 z-40 bg-charcoal/20 backdrop-blur-[2px]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=open]:duration-200 data-[state=closed]:duration-150'
          )}
        />
        <Dialog.Content
          aria-describedby={undefined}
          className="menu-shell fixed inset-0 z-50 flex flex-col overflow-y-auto bg-cream"
        >
          <Dialog.Title className="sr-only">{t('menuEyebrow')}</Dialog.Title>

          {/* Atmosphere layers — warm radial gradient + temple watermark + grain */}
          <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(120% 70% at 88% -8%, rgba(192,163,129,0.28), transparent 60%), radial-gradient(95% 60% at -8% 110%, rgba(143,168,155,0.18), transparent 60%), linear-gradient(180deg, #FDF8EF 0%, #F5EBD6 100%)',
              }}
            />
            <WatMahathatSilhouette className="absolute -right-12 bottom-10 w-[280px] text-brown/[0.06]" />
          </div>

          {/* Top bar — logo + hamburger close */}
          <div className="relative flex items-center justify-between px-6 pt-5">
            <Dialog.Close asChild>
              <Link
                href={`/${locale}`}
                aria-label={t('homeLabel', { hostelName: hostel.name })}
                className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
              >
                <Logo className="h-11 w-11" variant="dark" />
              </Link>
            </Dialog.Close>

            <Dialog.Close
              type="button"
              aria-label={t('closeMenu')}
              data-open="true"
              className="hamburger-trigger relative rounded-lg text-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              <span className="bar bar-1" aria-hidden="true" />
              <span className="bar bar-2" aria-hidden="true" />
              <span className="bar bar-3" aria-hidden="true" />
            </Dialog.Close>
          </div>

          {/* Eyebrow rule — "Menu" */}
          <div
            className="menu-rise mt-10 flex items-center gap-4 px-7"
            style={{ animationDelay: '60ms' }}
          >
            <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/70" />
            <span className="eyebrow text-brown/75">{t('menuEyebrow')}</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/25" />
          </div>

          {/* Editorial nav list — Playfair display with mono numerals */}
          <nav aria-label={t('openMenu')} className="px-7 pt-5">
            <ol className="flex flex-col">
              {sections.map((section, idx) => {
                const num = String(idx + 1).padStart(2, '0')
                const delay = `${120 + idx * 55}ms`
                const isActive = section.href
                  ? isActiveRoute(pathname, section.href)
                  : section.key === 'rooms' && isRoomsActive

                if (section.children) {
                  return (
                    <li
                      key={section.key}
                      className="menu-rise"
                      style={{ animationDelay: delay }}
                    >
                      <div
                        className={cn(
                          'flex items-baseline gap-5 py-2.5',
                          isActive ? 'text-brown' : 'text-charcoal/85'
                        )}
                      >
                        <span aria-hidden="true" className="pt-2 font-mono text-[10px] tracking-[0.22em] text-gold/80">
                          {num}
                        </span>
                        <span
                          className={cn(
                            'font-display text-[2rem] leading-[1.05] tracking-tight',
                            isActive && 'menu-item-active'
                          )}
                        >
                          {t(section.labelKey)}
                        </span>
                      </div>
                      <ul className="mt-1 mb-3 flex flex-col gap-2 pl-[3.6rem]">
                        {section.children.map((child) => {
                          const childActive = isActiveRoute(pathname, child.href)
                          return (
                            <li key={child.href}>
                              <Dialog.Close asChild>
                                <Link
                                  href={`/${locale}${child.href}`}
                                  aria-current={childActive ? 'page' : undefined}
                                  className={cn(
                                    'group inline-flex items-center gap-3 font-body text-[0.95rem] tracking-wide transition-colors',
                                    childActive
                                      ? 'text-brown'
                                      : 'text-charcoal/65 hover:text-brown'
                                  )}
                                >
                                  <span
                                    className={cn(
                                      'h-px transition-all duration-300',
                                      childActive
                                        ? 'w-7 bg-brown/60'
                                        : 'w-4 bg-gold/50 group-hover:w-7 group-hover:bg-brown/60'
                                    )}
                                  />
                                  {t(child.labelKey as Parameters<typeof t>[0])}
                                </Link>
                              </Dialog.Close>
                            </li>
                          )
                        })}
                      </ul>
                    </li>
                  )
                }

                return (
                  <li
                    key={section.key}
                    className="menu-rise"
                    style={{ animationDelay: delay }}
                  >
                    <Dialog.Close asChild>
                      <Link
                        href={`/${locale}${section.href}`}
                        aria-current={isActive ? 'page' : undefined}
                        className={cn(
                          'group flex items-baseline gap-5 py-2.5 transition-colors',
                          isActive
                            ? 'text-brown'
                            : 'text-charcoal/85 hover:text-brown'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'pt-2 font-mono text-[10px] tracking-[0.22em] transition-colors',
                            isActive ? 'text-brown/80' : 'text-gold/80'
                          )}
                        >
                          {num}
                        </span>
                        <span
                          className={cn(
                            'font-display text-[2rem] leading-[1.05] tracking-tight',
                            isActive && 'menu-item-active'
                          )}
                        >
                          {t(section.labelKey)}
                        </span>
                      </Link>
                    </Dialog.Close>
                  </li>
                )
              })}
            </ol>
          </nav>

          {/* Lotus break */}
          <div
            className="menu-rise"
            style={{ animationDelay: `${120 + sections.length * 55 + 40}ms` }}
          >
            <LotusBreak className="py-5" />
          </div>

          {/* Connect cluster */}
          <div
            className="menu-rise px-7"
            style={{ animationDelay: `${120 + sections.length * 55 + 100}ms` }}
          >
            <div className="flex items-center gap-4">
              <span className="h-px w-10 bg-gradient-to-r from-transparent to-gold/70" />
              <span className="eyebrow text-brown/75">{t('connectEyebrow')}</span>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/25" />
            </div>
            <div className="mt-4">
              <SocialLinks tone="dark" labels={socialLabels} />
            </div>
          </div>

          {/* Footer — auth + CTA + locale */}
          <div
            className="menu-rise mt-auto px-7 pb-10 pt-8"
            style={{ animationDelay: `${120 + sections.length * 55 + 160}ms` }}
          >
            <div className="mb-5 flex items-center justify-between text-sm">
              <Dialog.Close asChild>
                {guestSession ? (
                  <Link
                    href={`/${locale}/guest/profile`}
                    className="font-body text-charcoal/65 underline-offset-4 hover:text-brown hover:underline"
                  >
                    {t('myProfile')}
                  </Link>
                ) : (
                  <Link
                    href={`/${locale}/guest/login`}
                    className="font-body text-charcoal/65 underline-offset-4 hover:text-brown hover:underline"
                  >
                    {t('signIn')}
                  </Link>
                )}
              </Dialog.Close>
              <LocaleSwitcher
                locale={locale}
                tone="dark"
                label={t('selectLanguage')}
              />
            </div>

            <Dialog.Close asChild>
              <Link
                href={`/${locale}/book`}
                className="btn-primary block rounded-full py-4 text-center font-body text-[0.95rem] font-medium tracking-[0.04em] active:scale-[0.985]"
              >
                {t('bookNow')}
              </Link>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

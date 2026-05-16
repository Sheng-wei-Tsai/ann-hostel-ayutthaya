'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryNav, roomsMenu, isActiveRoute } from '@/lib/nav'
import { Logo } from '@/components/brand/Logo'
import { SocialLinks } from '@/components/layout/SocialLinks'
import { LocaleSwitcher } from '@/components/layout/LocaleSwitcher'
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetBody,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet'
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion'

interface NavMobileProps {
  locale: string
  guestSession?: { accountId: number; email: string } | null
  scrolled?: boolean
}

export function NavMobile({ locale, guestSession, scrolled = true }: NavMobileProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()

  const linkClass = (href: string) =>
    cn(
      'block py-3.5 text-base font-body transition-colors',
      isActiveRoute(pathname, href)
        ? 'text-brown font-medium'
        : 'text-charcoal/70 hover:text-brown'
    )

  const isRoomsActive =
    isActiveRoute(pathname, '/rooms/male-dorm') || isActiveRoute(pathname, '/rooms/female-dorm')

  const socialLabels: Record<string, string> = {
    socialInstagram: t('socialInstagram'),
    socialWhatsapp: t('socialWhatsapp'),
    socialEmail: t('socialEmail'),
    socialPhone: t('socialPhone'),
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label={t('openMenu')}
          className={cn(
            'p-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 transition-colors duration-fast',
            scrolled ? 'text-brown' : 'text-cream/90 hover:text-cream'
          )}
        >
          <Menu size={22} aria-hidden="true" />
        </button>
      </SheetTrigger>

      <SheetContent side="right">
        <SheetHeader>
          <SheetClose asChild>
            <Link href={`/${locale}`} aria-label={t('homeLabel')} className="flex items-center gap-2.5">
              <Logo className="w-12 h-12" />
            </Link>
          </SheetClose>
        </SheetHeader>

        <SheetBody>
          <nav aria-label={t('openMenu')}>
            {/* Home */}
            <SheetClose asChild>
              <Link
                href={`/${locale}`}
                aria-current={isActiveRoute(pathname, '/') ? 'page' : undefined}
                className={cn(linkClass('/'), 'border-b border-sand/50')}
              >
                {t('home')}
              </Link>
            </SheetClose>

            {/* Rooms accordion */}
            <Accordion type="single" collapsible defaultValue={isRoomsActive ? 'rooms' : undefined}>
              <AccordionItem value="rooms" className="border-b border-sand/50">
                <AccordionTrigger
                  className={cn(
                    'py-3.5 text-base',
                    isRoomsActive ? 'text-brown' : 'text-charcoal/70'
                  )}
                >
                  {t('rooms')}
                </AccordionTrigger>
                <AccordionContent>
                  <div className="flex flex-col pb-1">
                    {roomsMenu.map((item) => (
                      <SheetClose key={item.href} asChild>
                        <Link
                          href={`/${locale}${item.href}`}
                          aria-current={isActiveRoute(pathname, item.href) ? 'page' : undefined}
                          className={cn(
                            'py-2.5 pl-3 text-sm font-body transition-colors',
                            isActiveRoute(pathname, item.href)
                              ? 'text-brown font-medium'
                              : 'text-charcoal/65 hover:text-brown'
                          )}
                        >
                          {t(item.labelKey as Parameters<typeof t>[0])}
                        </Link>
                      </SheetClose>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>

            {/* Primary links */}
            {primaryNav.map((item) => (
              <SheetClose key={item.href} asChild>
                <Link
                  href={`/${locale}${item.href}`}
                  aria-current={isActiveRoute(pathname, item.href) ? 'page' : undefined}
                  className={cn(linkClass(item.href), 'border-b border-sand/50')}
                >
                  {t(item.labelKey as Parameters<typeof t>[0])}
                </Link>
              </SheetClose>
            ))}

            {/* Self Check-in */}
            <SheetClose asChild>
              <Link
                href={`/${locale}/self-checkin`}
                aria-current={isActiveRoute(pathname, '/self-checkin') ? 'page' : undefined}
                className={cn(linkClass('/self-checkin'), 'border-b border-sand/50')}
              >
                {t('selfCheckin')}
              </Link>
            </SheetClose>

            {/* Auth link */}
            <SheetClose asChild>
              {guestSession ? (
                <Link
                  href={`/${locale}/guest/profile`}
                  className={cn(linkClass('/guest/profile'), 'border-b border-sand/50')}
                >
                  {t('myProfile')}
                </Link>
              ) : (
                <Link
                  href={`/${locale}/guest/login`}
                  className={cn(linkClass('/guest/login'), 'border-b border-sand/50')}
                >
                  {t('signIn')}
                </Link>
              )}
            </SheetClose>
          </nav>

          <div className="mt-6">
            <SocialLinks tone="dark" labels={socialLabels} />
          </div>
        </SheetBody>

        <SheetFooter>
          <div className="flex items-center justify-between gap-4">
            <LocaleSwitcher locale={locale} tone="dark" label={t('selectLanguage')} />
            <SheetClose asChild>
              <Link
                href={`/${locale}/book`}
                className="btn-primary flex-1 text-center rounded-full py-3 text-base font-body font-medium"
              >
                {t('bookNow')}
              </Link>
            </SheetClose>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronDown, BedDouble } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryNav, roomsMenu, isActiveRoute } from '@/lib/nav'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface NavDesktopProps {
  locale: string
  scrolled?: boolean
}

export function NavDesktop({ locale, scrolled = true }: NavDesktopProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()

  const inactiveColor = scrolled ? 'text-charcoal/65' : 'text-cream/75'
  const activeColor   = scrolled ? 'text-brown' : 'text-cream'
  const hoverColor    = scrolled ? 'hover:text-brown' : 'hover:text-cream'

  const linkClass = (href: string) =>
    cn(
      'relative py-1 text-sm font-body transition-colors duration-fast',
      'after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-fast',
      `${hoverColor} hover:after:scale-x-100`,
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 rounded-sm',
      isActiveRoute(pathname, href)
        ? `${activeColor} font-medium after:scale-x-100`
        : inactiveColor
    )

  const isRoomsActive = isActiveRoute(pathname, '/rooms/male-dorm') || isActiveRoute(pathname, '/rooms/female-dorm')

  return (
    <ul className="flex items-center gap-7" role="list">
      {/* Rooms dropdown */}
      <li>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-current={isRoomsActive ? 'page' : undefined}
              className={cn(
                'flex items-center gap-1 py-1 text-sm font-body transition-colors duration-fast',
                'relative after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:bg-gold after:transition-transform after:duration-fast',
                `${hoverColor} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 rounded-sm`,
                isRoomsActive
                  ? `${activeColor} font-medium after:scale-x-100`
                  : `${inactiveColor} after:scale-x-0 hover:after:scale-x-100`
              )}
            >
              {t('rooms')}
              <ChevronDown size={13} className="transition-transform duration-fast [[data-state=open]_&]:rotate-180" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            {roomsMenu.map((item) => (
              <DropdownMenuItem key={item.href} asChild>
                <Link
                  href={`/${locale}${item.href}`}
                  aria-current={isActiveRoute(pathname, item.href) ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2.5',
                    isActiveRoute(pathname, item.href) && 'text-brown font-medium'
                  )}
                >
                  <BedDouble size={15} className="text-terracotta shrink-0" aria-hidden="true" />
                  {t(item.labelKey as Parameters<typeof t>[0])}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href={`/${locale}/book`} className="text-terracotta font-medium text-xs">
                {t('viewAllRooms')} →
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </li>

      {/* Primary nav links */}
      {primaryNav.map((item) => (
        <li key={item.href}>
          <Link
            href={`/${locale}${item.href}`}
            aria-current={isActiveRoute(pathname, item.href) ? 'page' : undefined}
            className={linkClass(item.href)}
          >
            {t(item.labelKey as Parameters<typeof t>[0])}
          </Link>
        </li>
      ))}
    </ul>
  )
}

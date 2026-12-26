import { hostel } from '@/lib/hostel'
export interface NavItem {
  href: string
  labelKey: string
}

export interface SocialItem {
  type: 'instagram' | 'whatsapp' | 'email' | 'phone'
  href: string
  labelKey: string
}

// Primary navigation (desktop top bar + mobile drawer)
export const primaryNav: NavItem[] = [
  { href: '/plan-around', labelKey: 'planAround' },
  { href: '/tours', labelKey: 'tours' },
  { href: '/events', labelKey: 'events' },
  { href: '/location', labelKey: 'location' },
  { href: '/about', labelKey: 'about' },
]

// Rooms dropdown / accordion
export const roomsMenu: NavItem[] = [
  { href: '/rooms/male-dorm', labelKey: 'maleDorm' },
  { href: '/rooms/female-dorm', labelKey: 'femaleDorm' },
]

// Footer — Stay column
export const stayNav: NavItem[] = [
  { href: '/rooms/male-dorm', labelKey: 'maleDorm' },
  { href: '/rooms/female-dorm', labelKey: 'femaleDorm' },
  { href: '/tours', labelKey: 'tours' },
  { href: '/coworking', labelKey: 'coWorking' },
  { href: '/events', labelKey: 'events' },
]

// Footer — Visit column
export const visitNav: NavItem[] = [
  { href: '/location', labelKey: 'location' },
  { href: '/self-checkin', labelKey: 'selfCheckin' },
  { href: '/about', labelKey: 'about' },
  { href: '/faq', labelKey: 'faq' },
  { href: '/contact', labelKey: 'contact' },
]

// Social links
export const social: SocialItem[] = [
  {
    type: 'instagram',
    href: 'https://www.instagram.com/unit2_hostel_ayutthaya',
    labelKey: 'socialInstagram',
  },
  {
    type: 'whatsapp',
    href: hostel.whatsapp,
    labelKey: 'socialWhatsapp',
  },
  {
    type: 'email',
    href: 'mailto:unittwo.ayu@gmail.com',
    labelKey: 'socialEmail',
  },
  {
    type: 'phone',
    href: hostel.tel,
    labelKey: 'socialPhone',
  },
]

/**
 * Returns true if `href` (locale-stripped) matches or is a parent of the given `pathname`.
 * `pathname` is from usePathname() — includes the locale prefix, e.g. `/en/rooms/male-dorm`.
 * `href` is a locale-stripped path, e.g. `/rooms/male-dorm`.
 */
export function isActiveRoute(pathname: string, href: string): boolean {
  const withoutLocale = pathname.replace(/^\/[a-z]{2,3}/, '') || '/'

  if (href === '/') {
    return withoutLocale === '/' || withoutLocale === ''
  }

  return withoutLocale === href || withoutLocale.startsWith(href + '/')
}

import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTranslator } from 'next-intl'
import { messagesForBookingMode, onlineBookingEnabled } from '@/lib/online-booking'
import { stayFromParams, whatsappBookingUrl } from '@/lib/contact-booking'
import { hostel, hostelValues } from '@/lib/hostel'
import en from '../../messages/en.json'
import th from '../../messages/th.json'
import zh from '../../messages/zh.json'

const catalogs = { en, th, zh }
type Tree = { [key: string]: string | Tree }

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('onlineBookingEnabled', () => {
  it.each([undefined, '', 'TRUE', 'True', '1', 'yes', ' true', 'true ', 'false'])('is off for %j', value => {
    expect(onlineBookingEnabled(value ?? '')).toBe(false)
  })
  it('reads the setting when it is called, and is off when it is unset', () => {
    vi.stubEnv('ONLINE_BOOKING_ENABLED', undefined)
    expect(onlineBookingEnabled()).toBe(false)
    vi.stubEnv('ONLINE_BOOKING_ENABLED', 'true')
    expect(onlineBookingEnabled()).toBe(true)
  })
})

describe('production environment', () => {
  function production(booking: string | undefined, sender: string | undefined) {
    vi.resetModules()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ONLINE_BOOKING_ENABLED', booking)
    vi.stubEnv('RESEND_FROM', sender)
    return import('@/lib/env')
  }
  it('still requires a sender when online booking is on', async () => {
    await expect(production('true', undefined)).rejects.toThrow('RESEND_FROM')
  })
  it.each([undefined, ''])('starts without a sender when online booking is off (%j)', async sender => {
    expect((await production(undefined, sender)).env.RESEND_FROM).toBeUndefined()
  })
  it('keeps a configured sender when online booking is off', async () => {
    expect((await production(undefined, 'hotel@example.org')).env.RESEND_FROM).toBe('hotel@example.org')
  })
})

describe('messagesForBookingMode', () => {
  it.each(['en', 'th', 'zh'] as const)('leaves every existing string alone when booking is on (%s)', locale => {
    const { bookingOff: _off, ...rest } = catalogs[locale]
    expect(messagesForBookingMode(catalogs[locale], true)).toEqual(rest)
  })

  it.each(['en', 'th', 'zh'] as const)('only replaces strings that exist, apart from the contact page (%s)', locale => {
    const { bookingOff, ...base } = catalogs[locale]
    const unknown: string[] = []
    const walk = (off: Tree, on: Tree | undefined, path: string) => {
      for (const [key, value] of Object.entries(off)) {
        const at = path + key
        if (at === 'book.contact') continue
        if (typeof value === 'string') {
          if (typeof on?.[key] !== 'string') unknown.push(at)
        } else walk(value, on?.[key] as Tree | undefined, at + '.')
      }
    }
    walk(bookingOff as Tree, base as Tree, '')
    expect(unknown).toEqual([])
  })

  it.each(['en', 'th', 'zh'] as const)('replaces copy that sends guests to online booking or an email (%s)', locale => {
    const on = createTranslator({ locale, messages: catalogs[locale] })
    const off = createTranslator({ locale, messages: messagesForBookingMode(catalogs[locale], false) as typeof en })
    for (const key of [
      'nav.bookNow', 'nav.viewAllRooms', 'home.hero.bookNow', 'home.availability.bookNow', 'home.availability.subtitle',
      'rooms.bookThisRoom', 'rooms.selectBed', 'rooms.selectDates', 'events.ctaBook', 'events.ctaBannerSubtitle',
      'events.bookStayForEvent', 'plan.ctaBook', 'plan.ctaBody', 'faq.items.cancel.a', 'faq.items.tours.a',
      'selfCheckin.step3.body', 'selfCheckin.step4.body', 'confirmation.pendingBody',
    ] as const) expect.soft(off(key), key).not.toBe(on(key))
    expect(off('selfCheckin.step3.body')).not.toMatch(/email|อีเมล|邮件|邮箱/i)
    expect(off('faq.items.tours.a')).not.toMatch(/online|ออนไลน์|在线/i)
    // Facts next to the replaced strings are untouched.
    expect(off('faq.items.checkin.a', hostelValues(locale))).toBe(on('faq.items.checkin.a', hostelValues(locale)))
  })
})

describe('contact booking', () => {
  const today = '2027-01-10'
  it('accepts only a real stay of 1 to 30 nights from today', () => {
    expect(stayFromParams('2027-01-10', '2027-01-12', today)).toEqual({ from: '2027-01-10', to: '2027-01-12' })
    for (const [from, to] of [
      [null, null], ['2027-01-12', null], ['2027-01-09', '2027-01-12'], ['2027-01-12', '2027-01-12'],
      ['2027-01-12', '2027-02-12'], ['2027-02-30', '2027-03-02'], ['hello', 'world'],
    ] as const) expect.soft(stayFromParams(from, to, today), `${from} ${to}`).toBeNull()
  })
  it('sends the message to the number published in hostel.ts', () => {
    const url = new URL(whatsappBookingUrl('Hi & hello? 2027-01-10'))
    expect(url.href.startsWith(hostel.whatsapp + '?text=')).toBe(true)
    expect(url.searchParams.get('text')).toBe('Hi & hello? 2027-01-10')
  })
})

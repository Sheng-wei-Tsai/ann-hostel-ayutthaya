// E2E: the site with ONLINE_BOOKING_ENABLED unset and no RESEND_FROM.
// Run with `pnpm test:e2e:booking-off` against a build and server in that mode.

import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
import en from '../../messages/en.json'
import th from '../../messages/th.json'
import zh from '../../messages/zh.json'
import { assertNoA11yViolations, futureDate } from './helpers'

const LOCALES = [['en', en], ['th', th], ['zh', zh]] as const
const WHATSAPP = 'https://wa.me/66990022486'
type Tree = { [key: string]: string | Tree }

// The banner copy is localized and covered by cookie-banner.spec.ts.
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'cookie_consent', value: 'rejected', url: baseURL! }])
})

/** Strings that booking-off mode replaces. Seeing one on a page means it was missed. */
function replacedStrings(messages: Tree) {
  const found: string[] = []
  const walk = (off: Tree, on: Tree | undefined) => {
    for (const [key, value] of Object.entries(off)) {
      const original = on?.[key]
      if (typeof value !== 'string') walk(value, original as Tree | undefined)
      else if (typeof original === 'string') found.push(original)
    }
  }
  walk(messages.bookingOff as Tree, messages)
  return found.map(text => text.replace('→', '').trim().toLowerCase())
}

async function visibleStrings(page: Page) {
  return page.locator('body').evaluate(body => {
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT)
    const texts: string[] = []
    while (walker.nextNode()) {
      if (!walker.currentNode.parentElement?.closest('script, style')) {
        texts.push((walker.currentNode.textContent ?? '').replace('→', '').trim().toLowerCase())
      }
    }
    return texts
  })
}

for (const [locale, messages] of LOCALES) {
  const off = messages.bookingOff
  const contact = off.book.contact

  test.describe(`booking off (${locale})`, () => {
    test('/book offers WhatsApp and phone instead of the booking flow', async ({ page }) => {
      await page.goto(`/${locale}/book`)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(contact.title)
      await expect(page).toHaveTitle(new RegExp(contact.title))
      const main = page.getByRole('main')
      await expect(main.getByRole('link', { name: contact.whatsapp }))
        .toHaveAttribute('href', `${WHATSAPP}?text=${encodeURIComponent(contact.message)}`)
      await expect(main.getByRole('link', { name: '+66 99 002 2486' })).toHaveAttribute('href', 'tel:+66990022486')
      await expect(main.getByRole('button')).toHaveCount(0)
      await expect(main.getByRole('textbox')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
        .toBeLessThanOrEqual(1)
      await assertNoA11yViolations(page)
    })

    test('/book puts the dates from the URL in the WhatsApp message', async ({ page }) => {
      const [from, to] = [futureDate(40), futureDate(43)]
      await page.goto(`/${locale}/book?from=${from}&to=${to}`)
      const link = page.getByRole('main').getByRole('link', { name: contact.whatsapp })
      const text = new URL((await link.getAttribute('href'))!).searchParams.get('text')
      expect(text).toBe(contact.messageWithDates.replace('{from}', from).replace('{to}', to))
      await expect(page.getByRole('main').getByText(`${from} → ${to}`)).toBeVisible()

      await page.goto(`/${locale}/book?from=2020-01-01&to=2020-01-03`)
      await expect(link).toHaveAttribute('href', `${WHATSAPP}?text=${encodeURIComponent(contact.message)}`)
    })

    test('booking links lead to the contact page with honest wording', async ({ page, isMobile }) => {
      await page.goto(`/${locale}`)
      const nav = isMobile ? page.getByRole('dialog') : page.getByRole('banner')
      if (isMobile) await page.getByRole('button', { name: messages.nav.openMenu }).click()
      await expect(nav.getByRole('link', { name: off.nav.bookNow })).toHaveAttribute('href', `/${locale}/book`)
      if (isMobile) await nav.getByRole('button', { name: messages.nav.closeMenu }).click()

      const available = page.getByRole('link', { name: off.home.availability.bookNow })
      await expect(available).toHaveAttribute('href', new RegExp(`^/${locale}/book\\?from=\\d{4}-\\d\\d-\\d\\d&to=`))

      await page.evaluate(() => window.scrollBy(0, 400))
      const sticky = page.locator('div.fixed[aria-hidden="false"]').getByRole('link', { name: off.home.hero.bookNow })
      await expect(sticky).toBeInViewport()
      await sticky.click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(contact.title)

      await page.goto(`/${locale}/rooms/female-dorm`)
      await page.getByRole('link', { name: off.rooms.bookThisRoom }).click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(contact.title)
    })

    // One tab per page: repeated navigation in one tab can fail in Chromium with ERR_TOO_MANY_RETRIES.
    for (const path of ['', '/rooms/male-dorm', '/tours', '/events', '/plan-around', '/faq', '/self-checkin', '/contact', '/about', '/book']) {
      test(`${path || '/'} does not keep the online booking or email copy`, async ({ page }) => {
        const replaced = replacedStrings(messages as unknown as Tree)
        expect(replaced.length).toBeGreaterThan(15)
        await page.goto(`/${locale}${path}`)
        await expect(page.getByRole('contentinfo')).toBeVisible()
        if (path === '/faq') {
          for (const key of ['cancel', 'tours'] as const) {
            await page.getByRole('button', { name: messages.faq.items[key].q }).click()
            await expect(page.getByText(off.faq.items[key].a)).toBeVisible()
          }
        }
        const shown = new Set(await visibleStrings(page))
        expect(replaced.filter(text => shown.has(text))).toEqual([])
      })
    }

    test('guest login says email sign-in is unavailable', async ({ page }) => {
      await page.goto(`/${locale}/guest/login`)
      const main = page.getByRole('main')
      await expect(main.getByText(messages.guest.login.emailUnavailable)).toBeVisible()
      await expect(main.getByRole('textbox')).toHaveCount(0)
      await expect(main.getByText(messages.guest.login.subtitle)).toHaveCount(0)
      await expect(main.getByRole('link', { name: messages.nav.socialWhatsapp })).toHaveAttribute('href', WHATSAPP)
      await assertNoA11yViolations(page)
    })

    test('a direct createPendingReservation call is refused and writes nothing', async ({ request }) => {
      const manifest = JSON.parse(readFileSync('.next/server/server-reference-manifest.json', 'utf8')) as {
        node: Record<string, { exportedName?: string }>
      }
      const actionId = Object.entries(manifest.node).find(([, a]) => a.exportedName === 'createPendingReservation')?.[0]
      expect(actionId).toBeTruthy()

      const db = new Client({ connectionString: process.env.DATABASE_URL })
      await db.connect()
      try {
        const rows = async () => (await db.query(`select
          (select count(*)::int from reservations) as reservations,
          (select count(*)::int from reservation_beds) as nights,
          (select count(*)::int from guests) as guests,
          (select count(*)::int from audit_log) as audit`)).rows[0]
        const bed = (await db.query('select id from beds order by id limit 1')).rows[0]
        const before = await rows()
        const response = await request.post(`/${locale}/book`, {
          headers: { 'Next-Action': actionId!, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' },
          data: JSON.stringify([{
            checkIn: futureDate(60), checkOut: futureDate(62), bedIds: [bed.id], locale,
            guest: { fullName: 'Direct Caller', email: `direct-${locale}@example.com`, gender: 'male' },
          }]),
        })
        const body = await response.text()
        expect(body).toContain('"ok":false')
        expect(body).toContain(messages.errors.onlineBookingOff.replace('{hostelPhone}', '+66 99 002 2486'))
        expect(await rows()).toEqual(before)
        expect((await db.query('select 1 from guests where email = $1', [`direct-${locale}@example.com`])).rowCount).toBe(0)
      } finally {
        await db.end()
      }
    })
  })
}

test('admin login says email sign-in is unavailable', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.getByText(en.guest.login.emailUnavailable)).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await assertNoA11yViolations(page)
})

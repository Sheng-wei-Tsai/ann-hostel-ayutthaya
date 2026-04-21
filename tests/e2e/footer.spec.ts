// E2E: Footer — link integrity, social links a11y, locale parity, axe.

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations, dismissDevOverlay } from './helpers'

const footerLinks = [
  '/en/rooms/male-dorm',
  '/en/rooms/female-dorm',
  '/en/tours',
  '/en/coworking',
  '/en/events',
  '/en/location',
  '/en/self-checkin',
  '/en/about',
  '/en/faq',
  '/en/contact',
]

test.describe('Footer link integrity', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('all footer nav links resolve without 404', async ({ page }) => {
    await page.goto('/en')
    await dismissDevOverlay(page)

    for (const url of footerLinks) {
      const response = await page.goto(url)
      expect(response?.status(), `${url} returned non-2xx`).toBeLessThan(400)
    }
  })

  test('footer social links have aria-label', async ({ page }) => {
    await page.goto('/en')
    await dismissDevOverlay(page)
    const footer = page.locator('footer')
    const socialLinks = footer.locator('a[aria-label]')
    const count = await socialLinks.count()
    expect(count).toBeGreaterThan(0)
  })

  test('external social links open in new tab with rel=noopener', async ({ page }) => {
    await page.goto('/en')
    await dismissDevOverlay(page)
    const footer = page.locator('footer')
    const externalLinks = footer.locator('a[target="_blank"]')
    const count = await externalLinks.count()
    for (let i = 0; i < count; i++) {
      const rel = await externalLinks.nth(i).getAttribute('rel')
      expect(rel).toContain('noopener')
    }
  })

  test('no critical a11y violations on footer region', async ({ page }) => {
    await page.goto('/en')
    await dismissDevOverlay(page)
    await assertNoA11yViolations(page)
  })
})

test.describe('Footer locale parity', () => {
  for (const locale of ['en', 'th', 'zh'] as const) {
    test(`footer renders correctly in ${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`)
      await dismissDevOverlay(page)
      const footer = page.locator('footer')
      await expect(footer).toBeVisible()
      // Logo link should exist in footer
      const logoLink = footer.getByRole('link').first()
      await expect(logoLink).toBeAttached()
    })
  }
})

test.describe('Footer copyright', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('copyright contains current year', async ({ page }) => {
    await page.goto('/en')
    await dismissDevOverlay(page)
    const footer = page.locator('footer')
    const year = new Date().getFullYear().toString()
    await expect(footer).toContainText(year)
  })
})

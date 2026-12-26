// E2E: Internationalisation — all 3 locales load, locale prefix works, no missing keys.
// Golden scenario #4: trilingual booking flow.

import { test, expect } from '@playwright/test'

const LOCALES = ['en', 'th', 'zh'] as const

// Every locale home page must load
for (const locale of LOCALES) {
  test(`Home page loads in ${locale}`, async ({ page }) => {
    const res = await page.goto(`/${locale}`)
    expect(res?.status()).toBeLessThan(400)
    await expect(page).toHaveTitle(/.+/)
  })
}

// Root / must redirect to /en (default locale)
test('Root / redirects to /en', async ({ page }) => {
  await page.goto('/')
  await page.waitForURL(/\/en/)
  expect(page.url()).toContain('/en')
})

// TH locale renders Thai text (at least some non-ASCII characters)
test('TH home page renders Thai characters', async ({ page }) => {
  await page.goto('/th')
  await expect(page.getByRole('contentinfo')).toBeVisible()
  const bodyText = await page.locator('body').innerText()
  // Thai script unicode range U+0E00–U+0E7F
  expect(/[\u0E00-\u0E7F]/.test(bodyText)).toBe(true)
})

// ZH locale renders Chinese characters
test('ZH home page renders Chinese characters', async ({ page }) => {
  await page.goto('/zh')
  await expect(page.getByRole('contentinfo')).toBeVisible()
  const bodyText = await page.locator('body').innerText()
  // CJK unified ideographs U+4E00–U+9FFF
  expect(/[\u4E00-\u9FFF]/.test(bodyText)).toBe(true)
})

// Locale pages for all static routes
const STATIC_PATHS = ['/about', '/contact', '/faq', '/location', '/coworking', '/tours']

for (const locale of LOCALES) {
  for (const path of STATIC_PATHS) {
    test(`${locale}${path} loads without error`, async ({ page }) => {
      const res = await page.goto(`/${locale}${path}`)
      expect(res?.status()).toBeLessThan(400)
    })
  }
}

// Book page is accessible in each locale
for (const locale of LOCALES) {
  test(`Book page loads in ${locale}`, async ({ page }) => {
    const res = await page.goto(`/${locale}/book`)
    expect(res?.status()).toBeLessThan(400)
    // Step 1 heading should be visible
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  })
}

// Admin login is NOT locale-prefixed
test('Admin login page is reachable at /admin/login', async ({ page }) => {
  const res = await page.goto('/admin/login')
  expect(res?.status()).toBeLessThan(400)
  // Should show an email input
  await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible()
})

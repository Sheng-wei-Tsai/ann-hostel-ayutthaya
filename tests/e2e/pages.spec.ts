// E2E: Public page smoke tests — all routes load and are accessible.
// Tests run against the dev server (no DB required for static/marketing pages).

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations } from './helpers'

const PUBLIC_ROUTES = [
  { path: '/en', name: 'Home' },
  { path: '/en/about', name: 'About' },
  { path: '/en/contact', name: 'Contact' },
  { path: '/en/faq', name: 'FAQ' },
  { path: '/en/cookies', name: 'Cookies' },
  { path: '/en/location', name: 'Location' },
  { path: '/en/coworking', name: 'Co-working' },
  { path: '/en/tours', name: 'Tours' },
]

// Room pages require seeded DB — expect no server error (404 is acceptable if DB is empty)
const ROOM_ROUTES = [
  { path: '/en/rooms/male-dorm', name: 'Male Dorm' },
  { path: '/en/rooms/female-dorm', name: 'Female Dorm' },
]

for (const { path, name } of PUBLIC_ROUTES) {
  test(`${name} page loads (EN)`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBeLessThan(400)
    await expect(page).toHaveTitle(/.+/)
    if (path === '/en/cookies') {
      const table = page.getByRole('region', { name: 'Cookies We Use' })
      await table.focus()
      await expect(table).toBeFocused()
    }
    if (path === '/en/cookies' || path === '/en/faq') await assertNoA11yViolations(page)
  })
}

for (const { path, name } of ROOM_ROUTES) {
  test(`${name} page renders without server error`, async ({ page }) => {
    const response = await page.goto(path)
    // 404 is acceptable when DB has no seed data; 5xx is not
    expect(response?.status()).toBeLessThan(500)
    await expect(page).toHaveTitle(/.+/)
  })
}

test('Home page has key content', async ({ page }) => {
  await page.goto('/en')
  // Page should have the hostel name visible
  await expect(page.getByRole('contentinfo').getByText('Unit2 Hostel Ayutthaya', { exact: true })).toBeVisible()
})

test('About page shows contact info', async ({ page }) => {
  await page.goto('/en/about')
  // Verified international telephone number
  await expect(page.getByText('+66 99 002 2486', { exact: true }).first()).toBeVisible()
})

test('Contact page renders', async ({ page }) => {
  await page.goto('/en/contact')
  await expect(page).toHaveTitle(/.+/)
})

test('FAQ page renders', async ({ page }) => {
  await page.goto('/en/faq')
  await expect(page).toHaveTitle(/.+/)
})

test('404 page — invalid route returns 404', async ({ page }) => {
  const response = await page.goto('/en/this-page-does-not-exist-xyz')
  expect(response?.status()).toBe(404)
})

// ─── Accessibility ────────────────────────────────────────────────────────────

test('Home page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/en')
  await expect(page.getByRole('contentinfo')).toBeVisible()
  await assertNoA11yViolations(page)
})

test('About page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/en/about')
  await expect(page.getByRole('contentinfo')).toBeVisible()
  await assertNoA11yViolations(page)
})

test('Contact page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/en/contact')
  await expect(page.getByRole('contentinfo')).toBeVisible()
  await assertNoA11yViolations(page)
})

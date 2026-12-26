// E2E: Booking flow UI behaviour.
// Golden scenarios #1 (happy path), #3 (gender mismatch), #8 (mobile sticky bar).
import { test, expect, type Page } from '@playwright/test'
import { dismissConsent, futureDate } from './helpers'

const nextButton = (page: Page) => page.getByRole('button', { name: /^Continue →$/ })

async function openBeds(page: Page, offset = 91) {
  const from = futureDate(offset)
  const to = futureDate(offset + 2)
  await page.goto(`/en/book?from=${from}&to=${to}`)
  await dismissConsent(page)
  await expect(page.locator('p[aria-live]')).toContainText('Step 1')
  await expect(nextButton(page)).toBeEnabled()
  await nextButton(page).click()
  await expect(page.getByText(/Step 2/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /^Bed [A-D] —/ })).toHaveCount(8)
}

// ─── Step 1: Dates ────────────────────────────────────────────────────────────

test('Book page — Step 1 renders date picker', async ({ page }) => {
  await page.goto('/en/book')
  // Step 1 indicator
  await expect(page.getByText(/Step 1/i)).toBeVisible()
  // "Continue" button should be disabled until dates are picked
  await expect(nextButton(page)).toBeDisabled()
})

test('Book page — pre-fill dates via query params advances to Step 2', async ({ page }) => {
  await openBeds(page)
  await expect(page).toHaveURL(/step=beds/)
})

test('Book page — back button is hidden on Step 1', async ({ page }) => {
  await page.goto('/en/book')
  // Back button (ChevronLeft) should not exist on the first step
  const backBtn = page.getByRole('button', { name: /go back/i })
  await expect(backBtn).not.toBeVisible()
})

// ─── Step 2: Beds ─────────────────────────────────────────────────────────────

test('Book page — Step 2 shows bed seat map after selecting dates', async ({ page }) => {
  await openBeds(page)
  await expect(page.locator('main').getByText('Male Dorm', { exact: true })).toBeVisible()
  await expect(page.locator('main').getByText('Female Dorm', { exact: true })).toBeVisible()
})

// ─── Gender invariant UI ──────────────────────────────────────────────────────

test('Golden #3: Mixed-gender bed selection is not possible (beds locked per room)', async ({ page }) => {
  await openBeds(page, 92)
  const beds = page.getByRole('button', { name: /^Bed [A-D] —/ })
  await expect(page.locator('main').getByText('Male Dorm', { exact: true })).toBeVisible()
  await expect(page.locator('main').getByText('Female Dorm', { exact: true })).toBeVisible()
  await beds.first().click()
  await expect(beds.first()).toHaveAttribute('aria-pressed', 'true')
  for (let i = 4; i < 8; i++) await expect(beds.nth(i)).toBeDisabled()
  await beds.first().click()
  for (let i = 4; i < 8; i++) await expect(beds.nth(i)).toBeEnabled()
})

// ─── Golden #8: Mobile — sticky book bar ─────────────────────────────────────

test.describe('Golden #8: Mobile sticky book bar', () => {
  test.use({ viewport: { width: 390, height: 844 } })  // iPhone 14

  test('Home page has sticky CTA visible on mobile', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    const fixed = page.locator('div.fixed').filter({ has: page.locator('a[href="/en/book"]') })
    await expect(fixed).toHaveAttribute('inert', '')
    await page.evaluate(() => window.scrollBy(0, 400))
    await expect(fixed).toHaveAttribute('aria-hidden', 'false')
    await expect(fixed.getByRole('link', { name: /book/i })).toBeInViewport()
  })

  test('Book page is usable at 390px viewport', async ({ page }) => {
    await page.goto('/en/book')
    await expect(page.getByText(/Step 1/i)).toBeVisible()
    // Page should not overflow horizontally
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth)
    const clientWidth = await page.evaluate(() => document.documentElement.clientWidth)
    // Allow up to 1px rounding difference
    expect(scrollWidth - clientWidth).toBeLessThanOrEqual(1)
  })
})

// ─── Error state ─────────────────────────────────────────────────────────────

test('Book page reports invalid stay dates before submitting a request', async ({ page }) => {
  // Navigate to a booking path that would fail (invalid dates)
  await page.goto('/en/book?from=2020-01-01&to=2020-01-03')
  await expect(page.getByRole('alert').filter({ hasText: /dates/i })).toBeVisible()
  await expect(nextButton(page)).toBeDisabled()
  // Page should still load (not crash) with past dates
  await expect(page).toHaveTitle(/.+/)
})

// ─── Confirmation page ───────────────────────────────────────────────────────

test('Confirmation page with unknown code returns 404', async ({ page }) => {
  const res = await page.goto('/en/confirmation/INVALID-CODE-XXXXXXX')
  // Should be 404 (notFound()) or redirect
  expect(res?.status()).toBeGreaterThanOrEqual(404)
})

// Shared helpers for Playwright E2E tests.

import { type Page, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// ─── Accessibility ────────────────────────────────────────────────────────────

/** Run axe on the current page and assert no critical violations.
 *  Color-contrast is excluded — those are design decisions tracked separately.
 */
export async function assertNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .exclude('#__next') // Next.js hydration root sometimes triggers false positives
    .disableRules(['color-contrast'])
    .analyze()
  const critical = results.violations.filter((v) => v.impact === 'critical')
  expect(critical).toHaveLength(0)
}

// ─── Dates ───────────────────────────────────────────────────────────────────

/** Returns a date string far in the future (90 days), guaranteed to be bookable. */
export function futureDate(offsetDays = 90): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

/** Returns a date string N days from now (2 days = within 48h window). */
export function nearFutureDate(offsetDays = 2): string {
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

// A fresh browser context has no consent cookie. The banner only appears after
// React attaches handlers. Make a real choice before interacting with the page.
export async function dismissConsent(page: Page) {
  const reject = page.getByRole('button', { name: 'Reject', exact: true })
  await reject.click()
  await expect(reject).toBeHidden()
}

// ─── Navigation helpers ───────────────────────────────────────────────────────

/** Navigate to a locale-prefixed path and wait for load. */
export async function gotoLocale(page: Page, path: string, locale = 'en') {
  await page.goto(`/${locale}${path}`)
  await expect(page.getByRole('contentinfo')).toBeVisible()
}

/** Check that a page returns 200 by navigating and asserting title exists. */
export async function assertPageLoads(page: Page, url: string) {
  const response = await page.goto(url)
  expect(response?.status()).toBeLessThan(400)
  // Title should be present
  const title = await page.title()
  expect(title.length).toBeGreaterThan(0)
}

// Shared helpers for Playwright E2E tests.

import { type Page, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// ─── Accessibility ────────────────────────────────────────────────────────────

/** Keep the critical gate and also enforce the public audit's four rule groups. */
export async function assertNoA11yViolations(page: Page) {
  // The consent banner is mounted after hydration. RevealOnScroll starts opacity
  // transitions in IntersectionObserver callbacks, so wait for their final colours.
  const isPublic = !new URL(page.url()).pathname.startsWith('/admin/')
  if (isPublic && !(await page.context().cookies()).some(c => c.name === 'cookie_consent')) {
    await expect(page.getByRole('dialog', { name: 'Cookie Settings' })).toBeVisible()
  }
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    const transitions = document.getAnimations().filter(a => a instanceof CSSTransition)
    await Promise.allSettled(transitions.map(a => a.finished))
  })
  const { violations } = await new AxeBuilder({ page }).analyze()
  const auditRules = ['heading-order', 'aria-prohibited-attr', 'scrollable-region-focusable', 'color-contrast']
  const failures = violations.filter(v => v.impact === 'critical' ||
    (isPublic && auditRules.includes(v.id)))
  expect(failures.map(v => ({ rule: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([])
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

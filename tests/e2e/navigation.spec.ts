// E2E: Navbar UX — desktop dropdowns, mobile sheet, locale switching, sticky, a11y.
// Note: Radix DropdownMenu sets role="menuitem" on anchor children, so we use
// getByRole('menuitem') (not 'link') for items inside dropdown menus.

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations, dismissConsent } from './helpers'

test.describe('Desktop navigation', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('nav links are visible on desktop', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav).toBeVisible()
    await expect(nav.getByRole('button', { name: /^rooms$/i })).toBeVisible()
  })

  test('Rooms dropdown opens and shows dorm links', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await page.getByRole('button', { name: /^rooms$/i }).click()
    // Radix DropdownMenu sets role="menuitem" on the anchor children
    await expect(page.getByRole('menuitem', { name: /^male dormitory$/i }).first()).toBeVisible({ timeout: 8000 })
    await expect(page.getByRole('menuitem', { name: /female dormitory/i }).first()).toBeVisible({ timeout: 8000 })
  })

  test('Rooms dropdown closes on Escape', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await page.getByRole('button', { name: /^rooms$/i }).click()
    await expect(page.getByRole('menuitem', { name: /^male dormitory$/i }).first()).toBeVisible({ timeout: 8000 })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menuitem', { name: /^male dormitory$/i }).first()).not.toBeVisible({ timeout: 5000 })
  })

  test('active link has aria-current="page"', async ({ page }) => {
    await page.goto('/en/tours')
    await dismissConsent(page)
    const toursLink = page.getByRole('link', { name: /^tours$/i }).first()
    await expect(toursLink).toHaveAttribute('aria-current', 'page')
  })

  test('Rooms trigger has aria-current when on a room page', async ({ page }) => {
    await page.goto('/en/rooms/male-dorm')
    await dismissConsent(page)
    const roomsBtn = page.getByRole('button', { name: /^rooms$/i })
    await expect(roomsBtn).toHaveAttribute('aria-current', 'page')
  })

  test('Book Now CTA links to /en/book', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    // Multiple Book Now links may exist (desktop + mobile) — check the first one in the nav
    const nav = page.getByRole('navigation', { name: 'Primary' })
    const bookLink = nav.getByRole('link', { name: /book now/i })
    const href = await bookLink.getAttribute('href')
    expect(href).toContain('/book')
  })

  test('navbar gains a backdrop after the globe hero', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    const header = page.locator('header').first()
    // Before scroll — transparent on home page
    await expect(header).not.toHaveClass(/bg-cream/)
    await page.evaluate(() => window.scrollTo({ top: window.innerHeight * 2.9, behavior: 'instant' }))
    await expect(header).toHaveClass(/bg-cream/)
  })

  test('navbar starts in scrolled state on non-home pages', async ({ page }) => {
    await page.goto('/en/tours')
    await dismissConsent(page)
    const header = page.locator('header').first()
    await expect(header).toHaveClass(/bg-cream/)
  })

  test('no critical a11y violations on desktop nav region', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await assertNoA11yViolations(page)
  })
})

test.describe('Mobile navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('hamburger button is visible on mobile', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible()
  })

  test('opens the Sheet drawer on hamburger click', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await page.getByRole('button', { name: /open menu/i }).click()
    const drawer = page.getByRole('dialog', { name: 'Menu', exact: true })
    await expect(drawer.getByRole('link', { name: /^tours$/i })).toBeVisible({ timeout: 8000 })
    await expect(drawer.getByRole('link', { name: /book now/i })).toBeVisible({ timeout: 8000 })
  })

  test('Escape closes the mobile drawer', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await page.getByRole('button', { name: /open menu/i }).click()
    const drawer = page.getByRole('dialog', { name: 'Menu', exact: true })
    await expect(drawer.getByRole('link', { name: /^tours$/i })).toBeVisible({ timeout: 8000 })
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(page.getByRole('button', { name: /open menu/i })).toBeFocused()
    await expect(drawer.getByRole('link', { name: /book now/i })).not.toBeVisible({ timeout: 5000 })
  })

  test('no critical a11y violations on mobile nav region', async ({ page }) => {
    await page.goto('/en')
    await dismissConsent(page)
    await assertNoA11yViolations(page)
  })
})

test.describe('Locale switcher', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('switching locale on /en/tours → /th/tours preserves path', async ({ page }) => {
    await page.goto('/en/tours')
    await dismissConsent(page)
    const langButton = page.getByRole('button', { name: /select language/i })
    await langButton.click()
    // Radix DropdownMenu sets role="menuitem" on Link children
    await expect(page.getByRole('menuitem', { name: /ภาษาไทย/i }).first()).toBeVisible({ timeout: 8000 })
    await page.getByRole('menuitem', { name: /ภาษาไทย/i }).first().click()
    await expect(page).toHaveURL(/\/th\/tours/, { timeout: 10000 })
  })

  test('switching locale on /en/tours → /zh/tours preserves path', async ({ page }) => {
    await page.goto('/en/tours')
    await dismissConsent(page)
    const langButton = page.getByRole('button', { name: /select language/i })
    await langButton.click()
    await expect(page.getByRole('menuitem', { name: /中文/i }).first()).toBeVisible({ timeout: 8000 })
    await page.getByRole('menuitem', { name: /中文/i }).first().click()
    await expect(page).toHaveURL(/\/zh\/tours/, { timeout: 10000 })
  })
})

test.describe('Skip-to-main link', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('skip link is present in DOM and points to #main-content', async ({ page }) => {
    await page.goto('/en')
    const skipLink = page.getByRole('link', { name: /skip to main content/i })
    await expect(skipLink).toHaveAttribute('href', '#main-content')
    const mainId = page.locator('#main-content')
    await expect(mainId).toBeAttached()
  })
})

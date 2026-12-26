import { dismissConsent } from './helpers'
// E2E: Plan Around itinerary feature
// Tests the pre-generated itinerary picker and place cards at /[locale]/plan-around

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations } from './helpers'

test.describe('Plan Around page — EN', () => {
  test('loads default (3hr) itinerary', async ({ page }) => {
    const res = await page.goto('/en/plan-around')
    expect(res?.status()).toBe(200)
    await expect(page).toHaveTitle(/Plan around/i)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Plan around UNIT 2')
  })

  test('shows at least 3 stop cards on 3hr plan', async ({ page }) => {
    await page.goto('/en/plan-around')
    const cards = page.locator('[class*="card-spring"]')
    await expect(cards).toHaveCount(await cards.count())
    expect(await cards.count()).toBeGreaterThanOrEqual(3)
  })

  test('duration picker switches plan via URL', async ({ page }) => {
    await page.goto('/en/plan-around')
    await dismissConsent(page)
    await page.getByRole('tab', { name: '1 day' }).click()
    await expect(page).toHaveURL(/duration=1d/)
    // 1-day plan has more stops than 3hr
    const stops = page.locator('[class*="card-spring"]')
    expect(await stops.count()).toBeGreaterThanOrEqual(5)
  })

  test('2-day plan renders two day headers', async ({ page }) => {
    await page.goto('/en/plan-around?duration=2d')
    await expect(page.getByRole('heading', { name: /Day 1/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Day 2/i })).toBeVisible()
  })

  test('3-day plan renders three day headers', async ({ page }) => {
    await page.goto('/en/plan-around?duration=3d')
    await expect(page.getByRole('heading', { name: /Day 1/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Day 2/i })).toBeVisible()
    await expect(page.getByRole('heading', { name: /Day 3/i })).toBeVisible()
  })

  test('map section and stop legend visible', async ({ page }) => {
    await page.goto('/en/plan-around')
    await expect(page.getByRole('heading', { name: /map of stops/i })).toBeVisible()
    await expect(page.getByRole('main').locator('iframe')).toBeVisible()
  })

  test('CTA buttons present', async ({ page }) => {
    await page.goto('/en/plan-around')
    await expect(page.getByRole('link', { name: /reserve a bed/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /bike rental/i })).toBeVisible()
  })

  test('no axe accessibility violations', async ({ page }) => {
    await page.goto('/en/plan-around')
    await assertNoA11yViolations(page)
  })
})

test.describe('Plan Around page — TH + ZH locales', () => {
  test('Thai locale renders translated title', async ({ page }) => {
    const res = await page.goto('/th/plan-around')
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('วางแผนรอบ UNIT 2')
  })

  test('Chinese locale renders translated title', async ({ page }) => {
    const res = await page.goto('/zh/plan-around')
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('围绕UNIT 2规划行程')
  })
})

test.describe('Plan Around — homepage strip', () => {
  test('homepage shows "Plan Around" duration pills linking to /plan-around', async ({ page }) => {
    await page.goto('/en')
    await expect(page.getByText('How long are you staying?')).toBeVisible()
    const halfDayLink = page.getByRole('link', { name: 'Half day' })
    await expect(halfDayLink).toBeVisible()
    await expect(halfDayLink).toHaveAttribute('href', /plan-around.*duration=6hr/)
  })
})

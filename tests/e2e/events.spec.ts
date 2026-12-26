// E2E: Events & Flights page — loads in all 3 locales, shows fallback when no data,
// no accessibility violations.

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations, dismissConsent } from './helpers'

test('Events page loads in English', async ({ page }) => {
  const response = await page.goto('/en/events')
  expect(response?.status()).toBeLessThan(400)
  await expect(page).toHaveTitle(/events/i)
})

test('Events page loads in Thai', async ({ page }) => {
  const response = await page.goto('/th/events')
  expect(response?.status()).toBeLessThan(400)
  await expect(page.locator('h1')).toBeVisible()
})

test('Events page loads in Chinese', async ({ page }) => {
  const response = await page.goto('/zh/events')
  expect(response?.status()).toBeLessThan(400)
  await expect(page.locator('h1')).toBeVisible()
})

test('Events page has no accessibility violations', async ({ page }) => {
  await page.goto('/en/events')
  await assertNoA11yViolations(page)
})

test('Events page renders tab navigation', async ({ page }) => {
  await page.goto('/en/events')
  await expect(page.getByRole('tab')).toHaveCount(2)
})

test('Events tab is active by default', async ({ page }) => {
  await page.goto('/en/events')
  const eventsTab = page.getByRole('tab').first()
  await expect(eventsTab).toHaveAttribute('aria-selected', 'true')
})

test('Flights tab switches panel', async ({ page }) => {
  await page.goto('/en/events')
  await dismissConsent(page)
  await page.getByRole('tab').nth(1).click()
  await expect(page.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tabpanel')).toBeVisible()
})

test('Home page "Explore & Arrive" section links to events', async ({ page }) => {
  await page.goto('/en')
  const link = page.getByRole('link', { name: /see all events/i })
  await expect(link).toBeVisible()
  await expect(link).toHaveAttribute('href', /\/en\/events/)
})

test('Events page is reachable from nav', async ({ page }) => {
  await page.goto('/en')
  await page.getByRole('link', { name: /events/i }).first().click()
  await expect(page).toHaveURL(/\/en\/events/)
})

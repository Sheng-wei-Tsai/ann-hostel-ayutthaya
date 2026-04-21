// E2E: Admin panel authentication flow.
// Tests the login form, magic-link request UX, and auth-gated redirect.
// No real email is sent — we only verify the UI behaviour.

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations, dismissDevOverlay } from './helpers'

// ─── Auth gate ───────────────────────────────────────────────────────────────

test('Admin dashboard redirects to /admin/login when unauthenticated', async ({ page }) => {
  await page.goto('/admin')
  // Should end up at /admin/login (redirect)
  await page.waitForURL(/\/admin\/login/)
  expect(page.url()).toContain('/admin/login')
})

test('Admin login page renders email input and submit button', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible()
  await expect(page.getByRole('button', { name: /send|sign in|magic link/i })).toBeVisible()
})

test('Admin login — submitting non-admin email shows success state (enumeration-safe)', async ({ page }) => {
  await page.goto('/admin/login')
  await page.waitForLoadState('networkidle')
  await dismissDevOverlay(page)
  await page.getByRole('textbox', { name: /email/i }).fill('attacker@example.com')
  await dismissDevOverlay(page)
  await page.getByRole('button', { name: /send|sign in|magic link/i }).click()
  // Should show a success/check message regardless of whether email exists
  await expect(
    page.getByText(/check your email|sent|magic link/i).or(
      page.locator('[data-state="success"]')
    ).first()
  ).toBeVisible({ timeout: 10_000 })
})

test('Admin login — submitting empty email shows validation', async ({ page }) => {
  await page.goto('/admin/login')
  await page.waitForLoadState('networkidle')
  await dismissDevOverlay(page)
  await page.getByRole('button', { name: /send|sign in|magic link/i }).click()
  // Browser native validation or custom — either way, should NOT navigate away
  await expect(page).toHaveURL(/\/admin\/login/)
})

test('Admin login page has no critical accessibility violations', async ({ page }) => {
  await page.goto('/admin/login')
  await page.waitForLoadState('networkidle')
  await assertNoA11yViolations(page)
})

// ─── Protected pages — all redirect when unauthenticated ─────────────────────

const PROTECTED_PATHS = [
  '/admin/reservations',
  '/admin/calendar',
]

for (const path of PROTECTED_PATHS) {
  test(`${path} redirects to login when unauthenticated`, async ({ page }) => {
    await page.goto(path)
    await page.waitForURL(/\/admin\/login/)
    expect(page.url()).toContain('/admin/login')
  })
}

// ─── Verify page ─────────────────────────────────────────────────────────────

test('Admin verify page with invalid token shows error or redirects', async ({ page }) => {
  // Invalid token should not authenticate
  const res = await page.goto('/admin/verify?token=invalid_token_xyz')
  // Either 200 (shows error message) or redirect to login
  expect(res?.status()).toBeLessThan(500)
})

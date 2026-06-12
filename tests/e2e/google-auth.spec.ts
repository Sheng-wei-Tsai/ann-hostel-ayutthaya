// E2E: "Continue with Google" OAuth routes + login-page integration.
// No real Google round-trip — we exercise the CSRF/error paths, which resolve
// before any network call to Google, so these pass with or without credentials.

import { test, expect } from '@playwright/test'
import { assertNoA11yViolations } from './helpers'

// ─── Callback CSRF / error handling ──────────────────────────────────────────

test('OAuth callback without a state cookie redirects to localized login with error', async ({ page }) => {
  // No state cookie set → nonce mismatch → bounce back to the guest login page.
  const res = await page.request.get('/api/auth/google/callback?code=fake&state=fake.th', {
    maxRedirects: 0,
  })
  expect(res.status()).toBeGreaterThanOrEqual(300)
  expect(res.status()).toBeLessThan(400)
  const location = res.headers()['location'] ?? ''
  expect(location).toContain('/th/guest/login')
  expect(location).toContain('error=oauth')
})

test('OAuth callback with a provider error redirects to login (no 500)', async ({ page }) => {
  const res = await page.request.get('/api/auth/google/callback?error=access_denied&state=x.en', {
    maxRedirects: 0,
  })
  expect(res.status()).toBeGreaterThanOrEqual(300)
  expect(res.status()).toBeLessThan(400)
  expect(res.headers()['location'] ?? '').toContain('/en/guest/login')
})

// ─── Start route ─────────────────────────────────────────────────────────────

test('OAuth start route issues a redirect (to Google, or to login when unconfigured)', async ({ page }) => {
  const res = await page.request.get('/api/auth/google?locale=en', { maxRedirects: 0 })
  expect(res.status()).toBeGreaterThanOrEqual(300)
  expect(res.status()).toBeLessThan(400)
  // Either Google's consent screen (configured) or the login fallback (not).
  const location = res.headers()['location'] ?? ''
  expect(location.includes('accounts.google.com') || location.includes('/guest/login')).toBe(true)
})

// ─── Login pages still work; Google button is optional (env-gated) ───────────

test('Guest login page renders the magic-link form and is accessible', async ({ page }) => {
  await page.goto('/en/guest/login')
  await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible()

  // The Google button only renders when credentials are configured. When it is
  // present, it must point at the start route carrying the current locale.
  const googleButton = page.getByRole('link', { name: /continue with google/i })
  if (await googleButton.count()) {
    await expect(googleButton.first()).toHaveAttribute('href', /\/api\/auth\/google\?locale=en/)
  }

  await assertNoA11yViolations(page)
})

test('Guest login Google button localizes the start-route locale', async ({ page }) => {
  await page.goto('/th/guest/login')
  await expect(page.locator('input#email')).toBeVisible() // label is localized; match by id
  const googleButton = page.getByRole('link', { name: /google/i })
  if (await googleButton.count()) {
    await expect(googleButton.first()).toHaveAttribute('href', /locale=th/)
  }
})

// E2E: while the consent banner is open it must not hide booking controls,
// for pointer or keyboard users.

import { test, expect, type Locator, type Page } from '@playwright/test'
import { dismissConsent, futureDate } from './helpers'

test.use({ viewport: { width: 390, height: 844 } })

const banner = (page: Page) => page.getByRole('dialog')
const continueTh = (page: Page) => page.getByRole('button', { name: /^ถัดไป →$/ })

/** Whole control inside the viewport area above the banner. */
async function expectClearOfBanner(page: Page, control: Locator) {
  await expect(async () => {
    const [box, cover] = await Promise.all([control.boundingBox(), banner(page).boundingBox()])
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(cover!.y)
  }).toPass({ timeout: 5_000 })
}

test('Thai booking — choosing dates shows Continue above the cookie banner', async ({ page }) => {
  await page.goto('/th/book')
  await expect(banner(page)).toBeVisible()
  await page.getByRole('button', { name: 'เดือนถัดไป' }).filter({ visible: true }).click()

  const days = page.getByRole('button', { name: /^\d{4}-\d{2}-1[02]$/ }).filter({ visible: true })
  await days.nth(0).click()
  await days.nth(1).click()

  await expectClearOfBanner(page, continueTh(page))
  await continueTh(page).click()
  await expect(page).toHaveURL(/step=beds/)
})

test('Thai booking — keyboard focus is never hidden behind the cookie banner', async ({ page, browserName }) => {
  await page.goto(`/th/book?from=${futureDate(91)}&to=${futureDate(93)}`)
  await expect(banner(page)).toBeVisible()
  // Safari only tabs to every control with Option held.
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'

  const footer = page.getByRole('contentinfo')
  const targets = [continueTh(page), footer.getByRole('link').last()]
  for (const target of targets) {
    for (let i = 0; i < 90; i++) {
      if (await target.evaluate(el => el === document.activeElement)) break
      await page.keyboard.press(tab)
    }
    await expect(target).toBeFocused()
    await expectClearOfBanner(page, target)
  }
})

test('Booking — the sticky reserve bar sits above the cookie banner', async ({ page }) => {
  await page.goto(`/en/book?from=${futureDate(91)}&to=${futureDate(93)}&step=beds`)
  await expect(banner(page)).toBeVisible()
  await page.getByRole('button', { name: /^Bed [A-D] —/ }).first().click()
  await expectClearOfBanner(page, page.getByRole('button', { name: /^Reserve — pay on arrival/ }))
})

test('Cookie banner — the reserved space is released after a choice', async ({ page }) => {
  await page.goto('/en/book')
  await expect(banner(page)).toBeVisible()
  const bottomPadding = () => page.evaluate(() => parseFloat(getComputedStyle(document.body).paddingBottom))
  await expect.poll(bottomPadding).toBeGreaterThan(50)
  await dismissConsent(page)
  await expect.poll(bottomPadding).toBe(0)
})

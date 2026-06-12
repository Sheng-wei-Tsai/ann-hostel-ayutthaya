// E2E: homepage must not overflow horizontally on small mobile viewports.
// Guards against full-bleed (-mx) carousels leaking a horizontal scrollbar.

import { test, expect } from '@playwright/test'

const MOBILE_WIDTHS = [320, 360, 390]

for (const width of MOBILE_WIDTHS) {
  test(`Home has no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    // Not networkidle: the availability SSE stream stays open for the life of
    // the page, so networkidle never settles. Wait for the footer instead.
    await page.goto('/en')
    await page.getByRole('contentinfo').waitFor()

    const overflow = await page.evaluate(() => {
      const el = document.documentElement
      return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }
    })
    // Allow 1px for sub-pixel rounding.
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1)
  })
}

// E2E: the server HTML must match what React renders in the browser.
// The mismatch only shows when React hydrates before the page payload has fully
// arrived, so the page is served through a proxy that trickles the HTML.

import { test, expect } from '@playwright/test'
import { startSlowHtmlProxy } from './slow-html'

let proxy: Awaited<ReturnType<typeof startSlowHtmlProxy>>
test.beforeAll(async ({}, info) => { proxy = await startSlowHtmlProxy(info.project.use.baseURL!) })
test.afterAll(() => proxy.close())

for (const path of ['/th', '/th/book', '/zh', '/zh/book', '/en', '/en/book', '/th/faq']) {
  test(`${path} hydrates without a mismatch on a slow connection`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })

    await page.goto(proxy.url + path)
    // The consent banner mounts in an effect, so it is only there after hydration.
    await expect(page.getByRole('dialog')).toBeVisible()

    expect(errors.filter(e => /react error #4\d\d|hydrat/i.test(e))).toEqual([])
  })
}

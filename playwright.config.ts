import { defineConfig, devices } from '@playwright/test'
import { onlineBookingEnabled } from './src/lib/online-booking'

const DEV_PORT = process.env.DEV_PORT ?? '3000'
// The booking-off suite needs a server started without online booking, so the
// two modes are separate runs (pnpm test:e2e and pnpm test:e2e:booking-off).
const BOOKING_OFF_SPEC = '**/booking-off.spec.ts'
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? `https://localhost:${DEV_PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  ...(onlineBookingEnabled() ? { testIgnore: BOOKING_OFF_SPEC } : { testMatch: BOOKING_OFF_SPEC }),
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 2,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    // Only the loopback test server has an ephemeral, self-signed certificate.
    ignoreHTTPSErrors: !process.env.PLAYWRIGHT_BASE_URL,
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'en-US',
    timezoneId: 'Asia/Bangkok',
  },
  projects: [
    // Primary: mobile iPhone 14 (default for all tests)
    {
      name: 'mobile-chrome',
      use: {
        ...devices['iPhone 14'],
        browserName: 'chromium',
      },
    },
    // Secondary: desktop Chrome
    {
      name: 'desktop-chrome',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
    // Accessibility on mobile Safari
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 14'] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: 'node scripts/e2e-server.mjs',
    url: BASE_URL,
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 120_000,
  },
})

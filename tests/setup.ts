import '@testing-library/jest-dom'
import { vi } from 'vitest'

// next/headers cannot run outside a Next.js request context in tests.
// Provide a minimal stub so server actions that read headers() don't throw.
vi.mock('next/headers', () => ({
  headers: vi.fn(async () => ({ get: (_key: string) => null })),
  cookies: vi.fn(async () => ({
    get: (_key: string) => undefined,
    set: vi.fn(),
    delete: vi.fn(),
  })),
}))

// Rate limiter is external infrastructure — always allow in tests.
vi.mock('@/lib/ratelimit', () => {
  const noop = { limit: async () => ({ success: true, limit: 0, remaining: 0, reset: 0, pending: Promise.resolve() }) }
  return { magicLinkLimiter: noop, bookingLimiter: noop, ownerApprovalLimiter: noop }
})

// Timezone: all date logic runs in Bangkok time
process.env.TZ = 'Asia/Bangkok'

// Env vars required by src/lib/env.ts — tests mock the DB and email layers,
// but env.ts is evaluated eagerly on any import that touches server libs.
// Use placeholder values; real secrets are never needed in unit/integration tests.
process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://test:test@localhost/test'
process.env.AUTH_SECRET = process.env.AUTH_SECRET ?? 'test-auth-secret-that-is-32-chars!!'
process.env.GUEST_AUTH_SECRET = process.env.GUEST_AUTH_SECRET ?? 'test-guest-secret-that-is-32-chr!!'
process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@example.com'
process.env.RESEND_API_KEY = process.env.RESEND_API_KEY ?? 're_test_key'
process.env.NEXT_PUBLIC_URL = process.env.NEXT_PUBLIC_URL ?? 'http://localhost:3000'
process.env.CRON_SECRET = process.env.CRON_SECRET ?? 'test-cron-secret-that-is-32-chars!!'
process.env.OWNER_WHATSAPP_NUMBER = process.env.OWNER_WHATSAPP_NUMBER ?? '+66990000000'
// The suites cover the full booking flow. booking-off tests switch this off themselves.
process.env.ONLINE_BOOKING_ENABLED = 'true'

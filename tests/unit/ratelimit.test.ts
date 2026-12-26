import { expect, it, vi } from 'vitest'

it('keeps failing closed after an initial production misconfiguration', async () => {
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('NEXT_PHASE', '')
  vi.stubEnv('ALLOW_UNRATELIMITED', '')
  vi.mock('@/lib/env', () => ({ env: {} }))
  try {
    const { bookingLimiter } = await vi.importActual<typeof import('@/lib/ratelimit')>('@/lib/ratelimit')
    for (const key of ['first', 'second']) {
      await expect(bookingLimiter.limit(key)).rejects.toThrow('Rate limiting required')
    }
  } finally {
    vi.unstubAllEnvs()
  }
})

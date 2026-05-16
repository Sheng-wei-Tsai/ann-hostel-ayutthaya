import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

// Noop limiter used when Upstash is not configured (dev / preview without Redis).
// Always returns success — rate limiting is a best-effort defence, not a hard requirement.
const noopResult = { success: true as const, limit: 0, remaining: 0, reset: 0, pending: Promise.resolve() }
const noop = { limit: async () => noopResult }

function makeRedis(): Redis | null {
  if (!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    // Block only on the production Vercel environment. NODE_ENV alone is too
    // coarse — Vercel preview deploys run with NODE_ENV=production but should
    // still boot for review. VERCEL_ENV is set by the platform.
    const isVercelProduction = process.env.VERCEL_ENV === 'production'
    if (isVercelProduction && process.env.ALLOW_UNRATELIMITED !== '1') {
      // Escape hatch: ALLOW_UNRATELIMITED=1 for emergency rollouts.
      throw new Error(
        'Rate limiting required in production. Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or set ALLOW_UNRATELIMITED=1 to bypass (not recommended).',
      )
    }
    logger.warn('ratelimit.upstash_not_configured', {
      message: 'Rate limiting disabled — set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN',
    })
    return null
  }
  return new Redis({
    url: env.UPSTASH_REDIS_REST_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN,
  })
}

function makeLimiter(redis: Redis | null, requests: number, window: `${number} ${'s' | 'm' | 'h' | 'd'}`) {
  if (!redis) return noop
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: false,
  })
}

const redis = makeRedis()

// 3 magic-link requests per email per hour
export const magicLinkLimiter = makeLimiter(redis, 3, '1 h')

// 5 booking submissions per IP per hour
export const bookingLimiter = makeLimiter(redis, 5, '1 h')

// 30 owner-approval requests per token per hour (defensive only)
export const ownerApprovalLimiter = makeLimiter(redis, 30, '1 h')

// 30 admin chat requests per admin session per minute
export const chatLimiter = makeLimiter(redis, 30, '1 m')

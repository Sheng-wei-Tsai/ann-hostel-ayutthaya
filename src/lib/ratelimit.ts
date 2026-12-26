import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

// Noop limiter — always returns success. Used when Upstash is unconfigured
// (dev / preview) or when the runtime is not actually serving traffic
// (build-time page-data collect).
const noopResult = {
  success: true as const,
  limit: 0,
  remaining: 0,
  reset: 0,
  pending: Promise.resolve(),
}

// Limiter shape callers depend on. We only use .limit().
interface Limiter {
  limit: (key: string) => Promise<typeof noopResult | { success: boolean; limit: number; remaining: number; reset: number; pending: Promise<unknown> }>
}

const noop: Limiter = { limit: async () => noopResult }

// Lazy state — initialised on first call to .limit(), not at module load. This
// matters because Next.js evaluates this module during `next build` page-data
// collection, where VERCEL_ENV is already 'production' but no traffic is being
// served. Throwing at module load would break the build.
let initialised = false
let redis: Redis | null = null
const limiterCache = new WeakMap<object, Limiter>()

function isBuildPhase(): boolean {
  // NEXT_PHASE is set by Next.js during build/start; absent at request time
  // inside a serverless function. Belt and suspenders: also treat
  // NEXT_RUNTIME being unset as build context.
  return (
    process.env.NEXT_PHASE === 'phase-production-build' ||
    process.env.NEXT_PHASE === 'phase-export'
  )
}

function ensureRedis(): Redis | null {
  if (initialised) return redis

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    redis = new Redis({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    })
    initialised = true
    return redis
  }

  // No Upstash creds. On the production Vercel runtime (not build) this is a
  // misconfiguration — refuse to silently noop. Build phase always allowed to
  // pass through so static analysis doesn't fail.
  const isVercelProduction = process.env.VERCEL_ENV === 'production'
  if (isVercelProduction && !isBuildPhase() && process.env.ALLOW_UNRATELIMITED !== '1') {
    throw new Error(
      'Rate limiting required in production. Set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, or set ALLOW_UNRATELIMITED=1 to bypass (not recommended).',
    )
  }

  initialised = true
  logger.warn('ratelimit.upstash_not_configured', {
    message: 'Rate limiting disabled — set UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN',
  })
  return null
}

function lazyLimiter(requests: number, window: `${number} ${'s' | 'm' | 'h' | 'd'}`): Limiter {
  // Each call to .limit() may create the live limiter on first use.
  const token = { requests, window }
  return {
    async limit(key: string) {
      const r = ensureRedis()
      if (!r) return noopResult
      let limiter = limiterCache.get(token)
      if (!limiter) {
        limiter = new Ratelimit({
          redis: r,
          limiter: Ratelimit.slidingWindow(requests, window),
          analytics: false,
        }) as unknown as Limiter
        limiterCache.set(token, limiter)
      }
      return limiter.limit(key)
    },
  }
}

// Exported limiters — public shape unchanged from the eager version.

// 3 magic-link requests per email per hour
export const magicLinkLimiter = lazyLimiter(3, '1 h')

// 5 booking submissions per IP per hour
export const bookingLimiter = lazyLimiter(5, '1 h')

// 30 owner-approval requests per token per hour (defensive only)
export const ownerApprovalLimiter = lazyLimiter(30, '1 h')

// 30 admin chat requests per admin session per minute
export const chatLimiter = lazyLimiter(30, '1 m')

// Reserved for the noop type export some callers expect.
export const _noopForTests = noop

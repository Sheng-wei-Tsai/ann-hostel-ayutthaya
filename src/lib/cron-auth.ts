// Constant-time CRON secret verification.
// String !== leaks length/prefix via timing — use timingSafeEqual instead.

import { timingSafeEqual } from 'node:crypto'
import { env } from '@/lib/env'

export function verifyCronSecret(authHeader: string | null): boolean {
  if (!authHeader) return false
  const expected = `Bearer ${env.CRON_SECRET}`
  if (authHeader.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected))
}

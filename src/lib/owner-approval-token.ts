// HMAC-signed approval tokens for one-click owner approve/reject from email.
// Tokens are single-use — jti is stored in consumed_tokens on first verification.
// 48h expiry. Uses AUTH_SECRET (already in env).

import { SignJWT, jwtVerify } from 'jose'
import { env } from '@/lib/env'
import { getDb } from '@/lib/db'
import { consumedTokens } from '@db/schema'
import { logger } from '@/lib/logger'

function getSecret(): Uint8Array {
  return new TextEncoder().encode(env.AUTH_SECRET)
}

export type ApprovalDecision = 'approve' | 'reject'

/** Returns a signed JWT that expires in 48h. Safe to embed in email links. */
export async function signApprovalToken(
  code: string,
  decision: ApprovalDecision
): Promise<string> {
  return new SignJWT({ code, decision })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(crypto.randomUUID())
    .setExpirationTime('48h')
    .setIssuedAt()
    .sign(getSecret())
}

/**
 * Peeks at the token payload without consuming it.
 * Use for read-only views (e.g. rendering the reject form on GET).
 * Does NOT protect against replay — use verifyApprovalToken for terminal actions.
 */
export async function peekApprovalToken(
  token: string
): Promise<{ code: string; decision: ApprovalDecision } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    const { code, decision, jti, exp } = payload
    if (typeof code !== 'string') return null
    if (decision !== 'approve' && decision !== 'reject') return null
    if (!jti || !exp) return null
    return { code, decision }
  } catch {
    return null
  }
}

/**
 * Verifies and consumes the token. Returns payload or null on any failure.
 * Second call with the same token returns null (replay protection).
 * Use only for terminal actions (approve GET action, reject POST).
 */
export async function verifyApprovalToken(
  token: string
): Promise<{ code: string; decision: ApprovalDecision } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    const { code, decision, jti, exp } = payload
    if (typeof code !== 'string') return null
    if (decision !== 'approve' && decision !== 'reject') return null
    if (!jti || !exp) return null

    // Consume token — duplicate insert (PK conflict) = replay attempt
    try {
      await getDb().insert(consumedTokens).values({
        jti,
        expiresAt: new Date(exp * 1000),
      })
    } catch {
      logger.warn('owner_approval.token_replayed', { jti, code })
      return null
    }

    return { code, decision }
  } catch {
    return null
  }
}

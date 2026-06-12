// Magic-link admin authentication.
// Magic-link tokens are single-use (jti stored in consumed_tokens on verify).
// Link TTL: 15 minutes. Session TTL: 30 days (separate cookie).
// Only ADMIN_EMAIL (env) is allowed to authenticate.

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'
import { getDb } from '@/lib/db'
import { consumedTokens } from '@db/schema'

const COOKIE_NAME = 'unit2_admin_token'
const MAGIC_LINK_TTL_SECONDS = 15 * 60          // 15 minutes — short-lived link
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60   // 30 days — owner logs in once, stays in

function getSecret(): Uint8Array {
  return new TextEncoder().encode(env.AUTH_SECRET)
}

// ─── Issue session cookie ─────────────────────────────────────────────────────
// Shared by magic-link verify and Google OAuth callback. Caller must already
// have authenticated the email (link consumed, or Google id_token verified).

export async function establishAdminSession(email: string): Promise<void> {
  const sessionToken = await new SignJWT({ email, type: 'session' })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret())

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_TTL_SECONDS,
    path: '/',
  })

  logger.info('admin.login', { emailHash: email.slice(0, 3) + '…' })
}

// ─── Issue a magic-link token ─────────────────────────────────────────────────

export async function issueMagicLinkToken(email: string): Promise<string> {
  if (email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) {
    throw new Error('Not an admin email')
  }

  return new SignJWT({ email, type: 'magic-link' })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${MAGIC_LINK_TTL_SECONDS}s`)
    .sign(getSecret())
}

// ─── Verify + consume token + set session cookie ──────────────────────────────

export async function verifyMagicLinkToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (payload.type !== 'magic-link') return false

    const email = payload.email as string
    if (email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) return false

    const jti = payload.jti
    const exp = payload.exp
    if (!jti || !exp) return false

    // Replay protection: consume the token (fails if already used)
    try {
      await getDb().insert(consumedTokens).values({
        jti,
        expiresAt: new Date(exp * 1000),
      })
    } catch {
      logger.warn('admin.magic_link_replayed', { jti })
      return false
    }

    // Issue a fresh session cookie (separate JWT, longer TTL)
    await establishAdminSession(email)
    return true
  } catch {
    return false
  }
}

// ─── Read current session ─────────────────────────────────────────────────────

export async function getAdminSession(): Promise<{ email: string } | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (!token) return null

    const { payload } = await jwtVerify(token, getSecret())
    if (payload.type !== 'session') return null

    return { email: payload.email as string }
  } catch {
    return null
  }
}

export async function requireAdminSession(): Promise<{ email: string }> {
  const session = await getAdminSession()
  if (!session) {
    throw new Error('Unauthorized')
  }
  return session
}

// ─── Sign out ─────────────────────────────────────────────────────────────────

export async function signOut(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

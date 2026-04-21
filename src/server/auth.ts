// Magic-link admin authentication.
// The owner receives a one-time link via email. No passwords.
// Tokens are stored in an HttpOnly cookie with a 24h expiry.
// Only ADMIN_EMAIL (env) is allowed to authenticate.

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { logger } from '@/lib/logger'

const COOKIE_NAME = 'unit2_admin_token'
const TOKEN_TTL_SECONDS = 24 * 60 * 60  // 24 hours

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('AUTH_SECRET must be at least 32 characters')
  }
  return new TextEncoder().encode(secret)
}

// ─── Issue a magic-link token ─────────────────────────────────────────────────

export async function issueMagicLinkToken(email: string): Promise<string> {
  const adminEmail = process.env.ADMIN_EMAIL
  if (!adminEmail || email.toLowerCase() !== adminEmail.toLowerCase()) {
    throw new Error('Not an admin email')
  }

  return new SignJWT({ email, type: 'magic-link' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
    .sign(getSecret())
}

// ─── Verify + set session cookie ─────────────────────────────────────────────

export async function verifyMagicLinkToken(token: string): Promise<boolean> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (payload.type !== 'magic-link') return false

    const email = payload.email as string
    const adminEmail = process.env.ADMIN_EMAIL
    if (!adminEmail || email.toLowerCase() !== adminEmail.toLowerCase()) return false

    // Issue session cookie
    const sessionToken = await new SignJWT({ email, type: 'session' })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
      .sign(getSecret())

    const cookieStore = await cookies()
    cookieStore.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: TOKEN_TTL_SECONDS,
      path: '/',
    })

    logger.info('admin.login', { email })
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

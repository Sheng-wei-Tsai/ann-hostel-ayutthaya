// Guest magic-link authentication.
// Magic-link tokens are single-use (jti stored in consumed_tokens on verify).
// Parallel to src/server/auth.ts (admin) — separate cookie, secret, and TTL.

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import { getDb } from '@/lib/db'
import { guestAccounts, guests, consumedTokens } from '@db/schema'
import { eq, and, isNull } from 'drizzle-orm'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'

const COOKIE_NAME = 'unit2_guest_token'
const MAGIC_LINK_TTL = 60 * 60            // 1 hour — email links expire fast
const SESSION_TTL = 30 * 24 * 60 * 60    // 30 days — travelers book weeks ahead

function getSecret(): Uint8Array {
  return new TextEncoder().encode(env.GUEST_AUTH_SECRET)
}

// ─── Issue a guest magic-link token ──────────────────────────────────────────

export async function issueGuestMagicLinkToken(email: string): Promise<string> {
  return new SignJWT({ email, type: 'guest-magic-link' })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${MAGIC_LINK_TTL}s`)
    .sign(getSecret())
}

// ─── Upsert account + claim bookings + set session cookie ────────────────────
// Shared by magic-link verify and Google OAuth callback. Caller must already
// have authenticated the email (link consumed, or Google id_token verified).
// `fullName` is used only when creating a new account (e.g. Google display name).

export async function establishGuestSession(
  rawEmail: string,
  fullName?: string
): Promise<{ accountId: number; email: string }> {
  const email = rawEmail.toLowerCase()
  const db = getDb()

  // Upsert guest account — creates on first login, updates lastLoginAt on return
  const existing = await db
    .select({ id: guestAccounts.id })
    .from(guestAccounts)
    .where(eq(guestAccounts.email, email))
    .limit(1)

  let accountId: number
  if (existing[0]) {
    accountId = existing[0].id
    await db
      .update(guestAccounts)
      .set({ lastLoginAt: new Date() })
      .where(eq(guestAccounts.id, accountId))
  } else {
    const [created] = await db
      .insert(guestAccounts)
      .values({
        email,
        fullName: fullName || email.split('@')[0] || email,
        lastLoginAt: new Date(),
      })
      .returning({ id: guestAccounts.id })
    accountId = created!.id
  }

  // Claim past bookings made with this email (one-time backfill)
  await db
    .update(guests)
    .set({ accountId })
    .where(and(eq(guests.email, email), isNull(guests.accountId)))

  // Issue 30-day session cookie (separate JWT, not the link JWT)
  const sessionToken = await new SignJWT({ accountId, email, type: 'guest-session' })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL}s`)
    .sign(getSecret())

  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_TTL,
    path: '/',
  })

  logger.info('guest.login', { emailHash: email.slice(0, 3) + '…' })
  return { accountId, email }
}

// ─── Verify token + consume jti + upsert account + set session cookie ────────

export async function verifyGuestMagicLink(
  token: string
): Promise<{ accountId: number; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    if (payload.type !== 'guest-magic-link') return null

    const jti = payload.jti
    const exp = payload.exp
    if (!jti || !exp) return null

    const email = (payload.email as string).toLowerCase()
    const db = getDb()

    // Replay protection: consume the token (fails if already used)
    try {
      await db.insert(consumedTokens).values({ jti, expiresAt: new Date(exp * 1000) })
    } catch {
      logger.warn('guest.magic_link_replayed', { jti })
      return null
    }

    return await establishGuestSession(email)
  } catch {
    return null
  }
}

// ─── Read current session ─────────────────────────────────────────────────────

export async function getGuestSession(): Promise<{ accountId: number; email: string } | null> {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (!token) return null

    const { payload } = await jwtVerify(token, getSecret())
    if (payload.type !== 'guest-session') return null

    return {
      accountId: payload.accountId as number,
      email: payload.email as string,
    }
  } catch {
    return null
  }
}

export async function requireGuestSession(): Promise<{ accountId: number; email: string }> {
  const session = await getGuestSession()
  if (!session) throw new Error('Unauthorized')
  return session
}

// ─── Sign out ─────────────────────────────────────────────────────────────────

export async function guestSignOut(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

// Google OAuth 2.0 / OpenID Connect helpers for "Continue with Google" sign-in.
// Pure functions — config is passed in, network goes through an injectable fetch.
// The id_token signature is NOT verified here: the token is received directly
// from Google's token endpoint over TLS, where the TLS channel authenticates
// the issuer (OIDC Core §3.1.3.7 permits skipping signature validation in
// this flow). Never call decodeIdTokenPayload on a token from any other source.

import { env } from '@/lib/env'

export const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth'
export const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token'

// CSRF state cookie shared by the OAuth start route and its callback.
// Lives here, not in the route file — Next.js route modules may only export
// known fields (GET, POST, dynamic, …), so a route cannot re-export a constant.
export const OAUTH_STATE_COOKIE = 'g_oauth_state'

export interface GoogleOAuthConfig {
  clientId: string
  clientSecret: string
  redirectUri: string
}

export interface GoogleIdentity {
  email: string
  emailVerified: boolean
  name?: string
}

// ─── Config from env (null = feature off, login pages hide the button) ───────

export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return null
  return {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: `${env.NEXT_PUBLIC_URL}/api/auth/google/callback`,
  }
}

// ─── Step 1: consent screen URL ───────────────────────────────────────────────

export function buildGoogleAuthUrl(
  config: Pick<GoogleOAuthConfig, 'clientId' | 'redirectUri'>,
  state: string
): string {
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })
  return `${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`
}

// ─── Step 2: exchange authorization code for an id_token ─────────────────────

export async function exchangeCodeForIdToken(
  code: string,
  config: GoogleOAuthConfig,
  fetchImpl: typeof fetch = fetch
): Promise<string | null> {
  try {
    const response = await fetchImpl(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    })
    if (!response.ok) return null

    const data: unknown = await response.json()
    if (typeof data !== 'object' || data === null) return null
    const idToken = (data as Record<string, unknown>).id_token
    return typeof idToken === 'string' ? idToken : null
  } catch {
    return null
  }
}

// ─── Step 3: read identity claims out of the id_token ────────────────────────

export function decodeIdTokenPayload(idToken: string): GoogleIdentity | null {
  const segments = idToken.split('.')
  if (segments.length !== 3) return null

  try {
    const json = Buffer.from(segments[1]!, 'base64url').toString('utf8')
    const payload: unknown = JSON.parse(json)
    if (typeof payload !== 'object' || payload === null) return null

    const claims = payload as Record<string, unknown>
    if (typeof claims.email !== 'string' || claims.email.length === 0) return null

    return {
      email: claims.email.toLowerCase(),
      emailVerified: claims.email_verified === true,
      ...(typeof claims.name === 'string' ? { name: claims.name } : {}),
    }
  } catch {
    return null
  }
}

import { describe, it, expect, vi } from 'vitest'
import {
  buildGoogleAuthUrl,
  decodeIdTokenPayload,
  exchangeCodeForIdToken,
  GOOGLE_AUTH_ENDPOINT,
  GOOGLE_TOKEN_ENDPOINT,
} from '@/lib/google-oauth'

const CONFIG = {
  clientId: 'test-client-id.apps.googleusercontent.com',
  clientSecret: 'test-client-secret',
  redirectUri: 'http://localhost:3000/api/auth/google/callback',
}

// Build an unsigned JWT-shaped token (header.payload.signature) for decode tests.
// Signature is not validated — the token comes straight from Google's token
// endpoint over TLS, so only structure matters here.
function fakeIdToken(payload: Record<string, unknown>): string {
  const b64 = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url')
  return `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(payload)}.fake-signature`
}

describe('buildGoogleAuthUrl', () => {
  const url = new URL(buildGoogleAuthUrl(CONFIG, 'state-abc-123'))

  it('points at the Google OAuth consent endpoint', () => {
    expect(`${url.origin}${url.pathname}`).toBe(GOOGLE_AUTH_ENDPOINT)
  })

  it('carries client_id, redirect_uri, and state', () => {
    expect(url.searchParams.get('client_id')).toBe(CONFIG.clientId)
    expect(url.searchParams.get('redirect_uri')).toBe(CONFIG.redirectUri)
    expect(url.searchParams.get('state')).toBe('state-abc-123')
  })

  it('requests an authorization code with openid email scope', () => {
    expect(url.searchParams.get('response_type')).toBe('code')
    const scope = url.searchParams.get('scope') ?? ''
    expect(scope).toContain('openid')
    expect(scope).toContain('email')
  })

  it('forces account chooser so shared devices do not auto-login', () => {
    expect(url.searchParams.get('prompt')).toBe('select_account')
  })
})

describe('decodeIdTokenPayload', () => {
  it('extracts email, verified flag, and name', () => {
    const token = fakeIdToken({
      email: 'Guest@Example.com',
      email_verified: true,
      name: 'Guest Person',
    })
    expect(decodeIdTokenPayload(token)).toEqual({
      email: 'guest@example.com', // lowercased — matches guests.email storage
      emailVerified: true,
      name: 'Guest Person',
    })
  })

  it('reports emailVerified false when Google omits the claim', () => {
    const token = fakeIdToken({ email: 'a@b.com' })
    expect(decodeIdTokenPayload(token)?.emailVerified).toBe(false)
  })

  it('returns null when email claim is missing', () => {
    expect(decodeIdTokenPayload(fakeIdToken({ name: 'No Email' }))).toBeNull()
  })

  it('returns null for malformed tokens', () => {
    expect(decodeIdTokenPayload('not-a-jwt')).toBeNull()
    expect(decodeIdTokenPayload('a.!!!not-base64!!!.c')).toBeNull()
    expect(decodeIdTokenPayload('')).toBeNull()
  })
})

describe('exchangeCodeForIdToken', () => {
  it('POSTs the code to the token endpoint and returns id_token', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ id_token: 'returned-id-token' }), { status: 200 })
    )

    const idToken = await exchangeCodeForIdToken('auth-code-xyz', CONFIG, fetchImpl)
    expect(idToken).toBe('returned-id-token')

    expect(fetchImpl).toHaveBeenCalledTimes(1)
    const [endpoint, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    expect(endpoint).toBe(GOOGLE_TOKEN_ENDPOINT)
    expect(init.method).toBe('POST')
    const body = new URLSearchParams(init.body as string)
    expect(body.get('code')).toBe('auth-code-xyz')
    expect(body.get('client_id')).toBe(CONFIG.clientId)
    expect(body.get('client_secret')).toBe(CONFIG.clientSecret)
    expect(body.get('redirect_uri')).toBe(CONFIG.redirectUri)
    expect(body.get('grant_type')).toBe('authorization_code')
  })

  it('returns null when Google rejects the code', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 })
    )
    expect(await exchangeCodeForIdToken('bad-code', CONFIG, fetchImpl)).toBeNull()
  })

  it('returns null when the response has no id_token', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ access_token: 'only-access' }), { status: 200 })
    )
    expect(await exchangeCodeForIdToken('code', CONFIG, fetchImpl)).toBeNull()
  })

  it('returns null when the network call throws', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('network down')
    })
    expect(await exchangeCodeForIdToken('code', CONFIG, fetchImpl)).toBeNull()
  })
})

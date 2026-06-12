// Start "Continue with Google" — set a CSRF state cookie and redirect to Google.
// One entry point for both owner and guest: the callback decides which session
// to issue based on whether the verified email matches ADMIN_EMAIL.

import { type NextRequest } from 'next/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { buildGoogleAuthUrl, getGoogleOAuthConfig } from '@/lib/google-oauth'
import { isValidLocale } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

export const STATE_COOKIE = 'g_oauth_state'
const STATE_TTL_SECONDS = 10 * 60 // 10 minutes — just long enough to finish consent

export async function GET(request: NextRequest) {
  const config = getGoogleOAuthConfig()

  const localeParam = request.nextUrl.searchParams.get('locale')
  const locale = localeParam && isValidLocale(localeParam) ? localeParam : 'en'

  // Feature off (no Google credentials) — fall back to the magic-link login page.
  if (!config) {
    redirect(`/${locale}/guest/login`)
  }

  // CSRF: a random nonce lives in both the state param (round-trips through
  // Google) and an httpOnly cookie. The callback requires them to match.
  const nonce = crypto.randomUUID()
  const state = `${nonce}.${locale}`

  const cookieStore = await cookies()
  cookieStore.set(STATE_COOKIE, nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', // sent on the top-level GET redirect back from Google
    maxAge: STATE_TTL_SECONDS,
    path: '/',
  })

  redirect(buildGoogleAuthUrl(config, state))
}

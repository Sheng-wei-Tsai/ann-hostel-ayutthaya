// Google OAuth callback — verify state, exchange the code, then issue the right
// session. Owner (email === ADMIN_EMAIL) gets an admin session and lands on the
// dashboard; everyone else gets a guest session and lands on their bookings.

import { type NextRequest } from 'next/server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import {
  decodeIdTokenPayload,
  exchangeCodeForIdToken,
  getGoogleOAuthConfig,
} from '@/lib/google-oauth'
import { establishAdminSession } from '@/server/auth'
import { establishGuestSession } from '@/server/guest-auth'
import { isValidLocale } from '@/lib/i18n'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'
import { STATE_COOKIE } from '../route'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const cookieStore = await cookies()

  // Parse state first so failures can return to the right localized login page.
  const stateParam = params.get('state') ?? ''
  const [nonce, stateLocale] = stateParam.split('.')
  const locale = stateLocale && isValidLocale(stateLocale) ? stateLocale : 'en'
  const guestLoginError = `/${locale}/guest/login?error=oauth`

  // CSRF: returned nonce must match the cookie set when the flow started.
  const expectedNonce = cookieStore.get(STATE_COOKIE)?.value
  cookieStore.delete(STATE_COOKIE)

  if (params.get('error') || !params.get('code') || !nonce || nonce !== expectedNonce) {
    logger.warn('oauth.google.state_mismatch', { hasCode: !!params.get('code') })
    redirect(guestLoginError)
  }

  const config = getGoogleOAuthConfig()
  if (!config) redirect(guestLoginError)

  const idToken = await exchangeCodeForIdToken(params.get('code')!, config!)
  const identity = idToken ? decodeIdTokenPayload(idToken) : null

  if (!identity) {
    logger.warn('oauth.google.exchange_failed')
    redirect(guestLoginError)
  }

  // Only trust Google-verified emails — an unverified address could be claimed
  // by someone who does not control it, defeating the email-based identity model.
  if (!identity!.emailVerified) {
    logger.warn('oauth.google.email_unverified', { emailHash: identity!.email.slice(0, 3) + '…' })
    redirect(guestLoginError)
  }

  if (identity!.email === env.ADMIN_EMAIL.toLowerCase()) {
    await establishAdminSession(identity!.email)
    logger.info('oauth.google.admin_login')
    redirect('/admin')
  }

  await establishGuestSession(identity!.email, identity!.name)
  logger.info('oauth.google.guest_login')
  redirect(`/${locale}/guest/profile`)
}

// Magic-link admin auth endpoints.
// POST /api/admin/auth  { email } → sends magic link email
// GET  /api/admin/auth?token=xxx  → validates token, sets session cookie, redirects

import { NextRequest, NextResponse } from 'next/server'
import { issueMagicLinkToken, verifyMagicLinkToken } from '@/server/auth'
import { emailConfigured, sendEmail } from '@/lib/resend'
import { serverMessage } from '@/lib/server-message'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'
import { magicLinkLimiter } from '@/lib/ratelimit'
import { createElement } from 'react'

export const dynamic = 'force-dynamic'

// POST — request a magic link
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const email: string = body?.email ?? ''

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Invalid email' }, { status: 400 })
  }

  // Key on IP to prevent email-enumeration timing attack (email-keyed limit reveals admin email)
  const ip = request.headers.get('x-vercel-forwarded-for')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? 'unknown'
  const { success } = await magicLinkLimiter.limit(`admin-magic-link:${ip}`)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests, try again later.' }, { status: 429 })
  }

  if (!emailConfigured()) {
    logger.error('admin.magic_link_unavailable')
    return NextResponse.json({ error: serverMessage('en', 'guest.login.emailUnavailable') }, { status: 503 })
  }

  try {
    const token = await issueMagicLinkToken(email)
    const magicUrl = `${env.NEXT_PUBLIC_URL}/api/admin/auth?token=${token}`

    const { AdminMagicLink } = await import('@/emails/AdminMagicLink')
    await sendEmail({
      to: email,
      subject: 'UNIT 2 Admin — Login Link',
      react: createElement(AdminMagicLink, { magicUrl }),
    })

    logger.info('admin.magic_link_sent', { email })
    return NextResponse.json({ ok: true })
  } catch (err) {
    // Don't reveal whether the email is the admin email
    logger.warn('admin.magic_link_denied', { email, error: String(err) })
    return NextResponse.json({ ok: true })  // Always 200 to prevent email enumeration
  }
}

// GET — validate magic link, create session, redirect to admin dashboard
export async function GET(request: NextRequest) {
  const token = new URL(request.url).searchParams.get('token')
  if (!token) return new Response(null, { status: 307, headers: { Location: '/admin/login' } })

  const valid = await verifyMagicLinkToken(token)
  if (!valid) {
    logger.warn('admin.magic_link_invalid', {})
    return new Response(null, { status: 307, headers: { Location: '/admin/login?error=invalid_token' } })
  }

  return new Response(null, { status: 307, headers: { Location: '/admin' } })
}

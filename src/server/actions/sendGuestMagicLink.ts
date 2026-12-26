'use server'

import { z } from 'zod'
import { headers } from 'next/headers'
import { issueGuestMagicLinkToken } from '@/server/guest-auth'
import { emailConfigured, sendEmail } from '@/lib/resend'
import { serverMessage } from '@/lib/server-message'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'
import { magicLinkLimiter } from '@/lib/ratelimit'
import { GuestMagicLink } from '@/emails/GuestMagicLink'
import React from 'react'

const schema = z.object({
  email: z.string().email(),
  locale: z.enum(['en', 'th', 'zh']).default('en'),
})

export async function sendGuestMagicLink(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = schema.safeParse({
    email: formData.get('email'),
    locale: formData.get('locale'),
  })
  if (!parsed.success) {
    return { ok: false, error: 'Invalid email address.' }
  }

  const { email, locale } = parsed.data

  if (!emailConfigured()) {
    logger.error('guest.magic_link.unavailable')
    return { ok: false, error: serverMessage(locale, 'guest.login.emailUnavailable') }
  }

  const headerStore = await headers()
  const ip = headerStore.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  const { success } = await magicLinkLimiter.limit(`guest-magic-link:${ip}:${email.toLowerCase()}`)
  if (!success) {
    return { ok: false, error: 'Too many requests, try again later.' }
  }

  try {
    const token = await issueGuestMagicLinkToken(email)
    const baseUrl = env.NEXT_PUBLIC_URL
    const magicUrl = `${baseUrl}/${locale}/guest/verify?token=${encodeURIComponent(token)}`

    const subjectByLocale: Record<string, string> = {
      en: 'UNIT 2 — Your sign-in link',
      th: 'UNIT 2 — ลิงค์เข้าสู่ระบบของคุณ',
      zh: 'UNIT 2 — 您的登录链接',
    }

    await sendEmail({
      to: email,
      subject: subjectByLocale[locale] ?? subjectByLocale['en']!,
      react: React.createElement(GuestMagicLink, { magicUrl, locale }),
    })

    logger.info('guest.magic_link.sent', { email, locale })
  } catch {
    // Never reveal whether the email exists — always return ok
    logger.error('guest.magic_link.failed', { email })
  }

  // Always return ok (no email enumeration)
  return { ok: true }
}

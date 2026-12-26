'use server'

import { z } from 'zod'
import { issueMagicLinkToken } from '@/server/auth'
import { emailConfigured, sendEmail } from '@/lib/resend'
import { serverMessage } from '@/lib/server-message'
import { logger } from '@/lib/logger'
import { env } from '@/lib/env'
import React from 'react'

const schema = z.object({
  email: z.string().email(),
})

export async function sendMagicLink(
  _prev: unknown,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = schema.safeParse({ email: formData.get('email') })
  if (!parsed.success) {
    return { ok: false, error: 'Invalid email address.' }
  }

  const { email } = parsed.data

  // Same answer for every address, so it does not reveal who the admin is.
  if (!emailConfigured()) {
    logger.error('admin.magic-link.unavailable')
    return { ok: false, error: serverMessage('en', 'guest.login.emailUnavailable') }
  }

  try {
    const token = await issueMagicLinkToken(email)
    const baseUrl = env.NEXT_PUBLIC_URL
    const link = `${baseUrl}/admin/verify?token=${encodeURIComponent(token)}`

    await sendEmail({
      to: email,
      subject: 'UNIT 2 Admin — Sign-in link',
      react: React.createElement(
        'div',
        { style: { fontFamily: 'sans-serif', maxWidth: '480px', margin: '0 auto' } },
        React.createElement('h2', { style: { color: '#2B2420' } }, 'UNIT 2 Admin'),
        React.createElement(
          'p',
          { style: { color: '#6C5242' } },
          'Click the link below to sign in. It expires in 15 minutes.',
        ),
        React.createElement(
          'a',
          {
            href: link,
            style: {
              display: 'inline-block',
              padding: '12px 24px',
              background: '#2B2420',
              color: '#FAF4E7',
              borderRadius: '8px',
              textDecoration: 'none',
              marginTop: '16px',
            },
          },
          'Sign in to Admin',
        ),
        React.createElement(
          'p',
          { style: { fontSize: '12px', color: '#9e9e9e', marginTop: '24px' } },
          'If you did not request this, ignore this email.',
        ),
      ),
    })

    logger.info('admin.magic-link.sent', { email })
    return { ok: true }
  } catch {
    // Don't reveal whether the email is an admin email
    return { ok: true }
  }
}

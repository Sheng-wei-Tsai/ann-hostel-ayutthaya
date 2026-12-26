// Resend email client — lazy singleton.
// Never import from client components.

import { Resend } from 'resend'
import type { ReactElement } from 'react'
import { env } from '@/lib/env'
import { logger } from '@/lib/logger'

let _resend: Resend | null = null

function getResend(): Resend {
  if (!_resend) {
    _resend = new Resend(env.RESEND_API_KEY)
  }
  return _resend
}

interface SendEmailOptions {
  to: string
  subject: string
  react: ReactElement
  replyTo?: string
}

interface SendEmailResult {
  ok: boolean
  id?: string
  error?: string
}

/** Check before promising anyone an email. */
export function emailConfigured(): boolean {
  return !!env.RESEND_FROM
}

export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  if (!emailConfigured()) {
    logger.error('email.sender_not_configured', { subject: options.subject })
    return { ok: false, error: 'RESEND_FROM is not configured' }
  }

  const resend = getResend()
  const { data, error } = await resend.emails.send({
    from: `UNIT 2 Hostel <${env.RESEND_FROM}>`,
    to: options.to,
    subject: options.subject,
    react: options.react,
    replyTo: options.replyTo ?? 'unittwo.ayu@gmail.com',
  })

  if (error) {
    return { ok: false, error: error.message }
  }

  return { ok: true, id: data?.id }
}

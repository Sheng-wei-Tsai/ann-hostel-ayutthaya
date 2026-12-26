import { onlineBookingEnabled } from './online-booking'

const hosted = 'https://annhostelinayutthaya.vercel.app'
const retired = ['unit2', 'co'].join('.')

function isRetired(host: string) {
  return host === retired || host.endsWith('.' + retired)
}

export function siteUrl(value = process.env.NEXT_PUBLIC_URL, production = process.env.NODE_ENV === 'production') {
  try {
    const url = new URL(value ?? '')
    const host = url.hostname.replace(/\.+$/, '')
    if (url.username || url.password || isRetired(host)) return hosted
    if (!production && ['http:', 'https:'].includes(url.protocol)) return url.origin
    if (url.protocol === 'https:' && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) && !host.endsWith('.localhost')) {
      return url.origin
    }
  } catch {
    // Missing or malformed deployment setting. Never derive email links from Host.
  }
  return hosted
}

/** Undefined means no email can be sent. Only allowed in production while online booking is off. */
export function senderEmail(
  value: string | undefined,
  production = process.env.NODE_ENV === 'production',
  required = onlineBookingEnabled(),
) {
  if (!value && !production) return 'onboarding@resend.dev'
  if (!value && !required) return undefined
  if (!value || isRetired(value.split('@').pop()!.toLowerCase())) {
    throw new Error('RESEND_FROM must be a verified sender email in production')
  }
  return value
}

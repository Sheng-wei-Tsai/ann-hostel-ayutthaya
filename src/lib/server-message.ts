// Localized errors for server actions, which receive the locale as input.
import { createTranslator } from 'next-intl'
import { hostel } from '@/lib/hostel'
import en from '../../messages/en.json'
import th from '../../messages/th.json'
import zh from '../../messages/zh.json'

export function serverMessage(locale: unknown, key: 'errors.onlineBookingOff' | 'guest.login.emailUnavailable') {
  const [name, messages] = locale === 'th' ? ['th', th] as const : locale === 'zh' ? ['zh', zh] as const : ['en', en] as const
  return createTranslator({ locale: name, messages })(key, { hostelPhone: hostel.phone })
}

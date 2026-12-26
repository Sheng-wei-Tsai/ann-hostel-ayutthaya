import { redirect } from 'next/navigation'
import { verifyGuestMagicLink } from '@/server/guest-auth'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const lang = params.get('locale')
  const locale = lang === 'zh' || lang === 'th' ? lang : 'en'
  const token = params.get('token')
  const session = token && await verifyGuestMagicLink(token)
  redirect(`/${locale}/guest/${session ? 'profile' : 'verify'}`)
}

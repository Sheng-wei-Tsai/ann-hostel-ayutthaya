import { redirect } from 'next/navigation'
import { verifyMagicLinkToken } from '@/server/auth'

export default async function AdminVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams

  if (!token) {
    redirect('/admin/login')
  }

  const ok = await verifyMagicLinkToken(token)

  if (!ok) {
    redirect('/admin/login?error=invalid')
  }

  redirect('/admin')
}

import { redirect } from 'next/navigation'

export default async function AdminVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams

  if (!token) {
    redirect('/admin/login')
  }

  redirect(`/api/admin/auth?token=${encodeURIComponent(token)}`)
}

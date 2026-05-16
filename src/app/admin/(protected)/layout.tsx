import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAdminSession } from '@/server/auth'

export const metadata: Metadata = {
  title: {
    template: '%s | UNIT 2 Admin',
    default: 'UNIT 2 Admin',
  },
  robots: { index: false, follow: false },
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getAdminSession()

  // Auth gate — unauthenticated requests go to login page
  // The login page itself is at /admin/login and must not be gated
  if (!session) {
    redirect('/admin/login')
  }

  return (
    <div className="min-h-[100dvh] bg-cream">
      <header className="bg-charcoal text-cream px-6 h-14 flex items-center justify-between sticky top-0 z-40">
        <span className="font-display text-lg tracking-wide">UNIT 2 Admin</span>
        <form
          action={async () => {
            'use server'
            const { signOut } = await import('@/server/auth')
            await signOut()
            redirect('/admin/login')
          }}
        >
          <button
            type="submit"
            className="text-xs font-body text-cream/60 hover:text-cream transition-colors"
          >
            Sign out
          </button>
        </form>
      </header>
      <main className="p-6">{children}</main>
    </div>
  )
}

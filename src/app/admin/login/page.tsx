import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAdminSession } from '@/server/auth'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = {
  title: 'Sign in | UNIT 2 Admin',
  robots: { index: false, follow: false },
}

export default async function AdminLoginPage() {
  const session = await getAdminSession()
  if (session) {
    redirect('/admin')
  }

  return (
    <div className="min-h-[100dvh] bg-cream flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl text-brown mb-2">UNIT 2 Admin</h1>
          <p className="font-body text-sm text-charcoal/60">
            Enter your admin email to receive a sign-in link.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}

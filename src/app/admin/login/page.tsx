import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getAdminSession } from '@/server/auth'
import { LoginForm } from './LoginForm'
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton'
import { getGoogleOAuthConfig } from '@/lib/google-oauth'
import { emailConfigured } from '@/lib/resend'
import messages from '../../../../messages/en.json'

export const metadata: Metadata = {
  title: 'Sign in | UNIT 2 Admin',
  robots: { index: false, follow: false },
}

export default async function AdminLoginPage() {
  const session = await getAdminSession()
  if (session) {
    redirect('/admin')
  }

  const googleEnabled = getGoogleOAuthConfig() !== null
  const emailEnabled = emailConfigured()

  return (
    <div className="min-h-[100dvh] bg-cream flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl text-brown mb-2">UNIT 2 Admin</h1>
          <p className="font-body text-sm text-charcoal/60">
            {!emailEnabled
              ? messages.guest.login.emailUnavailable
              : googleEnabled
              ? 'Sign in with Google, or get a one-time email link.'
              : 'Enter your admin email to receive a sign-in link.'}
          </p>
        </div>
        {googleEnabled && (
          <div className="mb-5">
            <GoogleSignInButton label="Continue with Google" locale="en" />
            {emailEnabled && (
              <div className="flex items-center gap-3 mt-5">
                <span className="h-px flex-1 bg-charcoal/10" />
                <span className="text-xs font-body uppercase tracking-wider text-charcoal/40">or</span>
                <span className="h-px flex-1 bg-charcoal/10" />
              </div>
            )}
          </div>
        )}
        {emailEnabled && <LoginForm />}
      </div>
    </div>
  )
}

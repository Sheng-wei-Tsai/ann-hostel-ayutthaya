import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-cream flex flex-col items-center justify-center px-5 text-center">
      <h1 className="font-display text-6xl text-brown mb-4">404</h1>
      <p className="font-body text-charcoal/60 mb-8">Page not found.</p>
      <Link
        href="/en"
        className="btn-primary inline-flex items-center rounded-full px-6 py-3 text-sm font-body font-medium"
      >
        Back to Home
      </Link>
    </main>
  )
}

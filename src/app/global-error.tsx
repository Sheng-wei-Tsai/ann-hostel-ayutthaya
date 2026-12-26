'use client'

import { hostel } from '@/lib/hostel'
import { useEffect } from 'react'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      console.error('[global-error]', error.message, error.digest)
    }
  }, [error])

  return (
    <html lang="en">
      <head>
        <title>Something went wrong | {hostel.name}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#7B5E1A" />
      </head>
      <body
        style={{
          margin: 0,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          background: '#F7F1E3',
          color: '#3A2E1F',
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <main style={{ maxWidth: 480, textAlign: 'center' }}>
          <h1
            style={{
              fontSize: 32,
              fontWeight: 600,
              marginBottom: 16,
              color: '#7B5E1A',
            }}
          >
            Something went wrong
          </h1>
          <p style={{ marginBottom: 24, lineHeight: 1.6, opacity: 0.7 }}>
            An unexpected error occurred. Please try again, or return to the homepage.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={reset}
              style={{
                background: '#7B5E1A',
                color: '#F7F1E3',
                border: 'none',
                padding: '12px 24px',
                borderRadius: 8,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            <button
              onClick={() => {
                if (typeof window !== 'undefined') window.location.href = '/'
              }}
              style={{
                background: 'transparent',
                color: '#3A2E1F',
                border: '1px solid #C9B98A',
                padding: '12px 24px',
                borderRadius: 8,
                fontSize: 15,
                cursor: 'pointer',
              }}
            >
              Home
            </button>
          </div>
          {error.digest && (
            <p style={{ marginTop: 24, fontSize: 12, fontFamily: 'monospace', opacity: 0.4 }}>
              ref: {error.digest}
            </p>
          )}
        </main>
      </body>
    </html>
  )
}

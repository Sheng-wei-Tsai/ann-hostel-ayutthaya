'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[admin-error]', error.message, error.digest)
  }, [error])

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-5">
      <div className="max-w-md w-full text-center space-y-5">
        <h2 className="font-display text-2xl text-brown">Something went wrong</h2>
        <p className="font-body text-charcoal/55">{error.message || 'An unexpected error occurred in the admin panel.'}</p>
        <div className="flex gap-3 justify-center">
          <Button onClick={reset} variant="primary" size="md">
            Try again
          </Button>
        </div>
        {error.digest && (
          <p className="text-xs font-mono text-charcoal/30">ref: {error.digest}</p>
        )}
      </div>
    </div>
  )
}

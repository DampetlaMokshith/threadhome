'use client'

import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('App Error:', error)
  }, [error])

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <h2 className="type-title text-foreground mb-4">Something went wrong</h2>
      <p className="type-body text-gray-600 max-w-md mb-6">
        An unexpected error occurred. Please try again.
      </p>
      <Button onClick={() => reset()} className="type-link font-medium">
        Try Again
      </Button>
    </div>
  )
}


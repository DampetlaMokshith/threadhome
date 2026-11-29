'use client'

import { useEffect } from 'react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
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
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="type-title text-foreground mb-4">Something went wrong</h1>
        <p className="type-body text-gray-600 max-w-md mb-6">
          An unexpected error occurred. Please try again.
        </p>
        <Button onClick={() => reset()} className="type-link font-medium">
          Try Again
        </Button>
      </main>
      <Footer />
    </div>
  )
}

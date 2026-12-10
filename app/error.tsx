'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { EmptyState } from '@/components/ui/empty-state'
import { TextMorph } from '@/components/ui/text-morph'
import { Alert02Icon } from '@hugeicons/core-free-icons'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [isRetrying, setIsRetrying] = useState(false)

  useEffect(() => {
    console.error('App Error:', error)
    setIsRetrying(false)
  }, [error])

  const handleRetry = () => {
    setIsRetrying(true)
    reset()
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <EmptyState
          icon={Alert02Icon}
          titlePrimary="Something"
          titleMuted="went wrong"
          description="An unexpected error occurred. Please try again."
          action={{
            label: <TextMorph>{isRetrying ? 'Retrying...' : 'Try Again'}</TextMorph>,
            onClick: handleRetry,
          }}
        />
      </main>
      <Footer />
    </div>
  )
}

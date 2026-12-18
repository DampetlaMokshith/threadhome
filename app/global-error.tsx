'use client'

import { useEffect, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Alert02Icon } from '@hugeicons/core-free-icons'
import { TextMorph } from '@/components/ui/text-morph'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [isRetrying, setIsRetrying] = useState(false)

  useEffect(() => {
    console.error('Global Error:', error)
    setIsRetrying(false)
  }, [error])

  const handleRetry = () => {
    setIsRetrying(true)
    reset()
  }

  return (
    <html lang="en">
      <body className="font-sans antialiased bg-white text-black min-h-screen flex items-center justify-center p-4">
        <div className="text-center max-w-md py-14 px-4 flex flex-col items-center justify-center">
          <div className="mb-5">
            <HugeiconsIcon
              icon={Alert02Icon}
              className="mx-auto h-12 w-12 text-[#75736e]/60 stroke-[1.5]"
            />
          </div>
          <h2 className="text-2xl font-medium tracking-tight text-black mb-2">
            Something <span className="text-[#75736e]">went wrong</span>
          </h2>
          <p className="text-[#75736e] mb-7">
            A critical error occurred. Please try again.
          </p>
          <button
            onClick={handleRetry}
            className="rounded-[10px] px-6 h-10 bg-[#27272a] text-white text-sm font-medium hover:bg-[#3f3f46] cursor-pointer transition-all active:scale-[0.98]"
          >
            <TextMorph>{isRetrying ? 'Retrying...' : 'Try Again'}</TextMorph>
          </button>
        </div>
      </body>
    </html>
  )
}


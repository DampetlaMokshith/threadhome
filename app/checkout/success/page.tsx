'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Award01Icon,
  CheckmarkBadge01Icon,
  Mail01Icon,
  PackageIcon,
} from '@hugeicons/core-free-icons'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { Button } from '@/components/ui/button'
import { TextMorph } from '@/components/ui/text-morph'

const NEXT_STEPS = [
  {
    icon: Mail01Icon,
    title: 'Email Confirmation',
    description: 'Order summary and GST tax invoice sent to your inbox.',
  },
  {
    icon: PackageIcon,
    title: 'Insured Dispatch',
    description: 'Track packing and live delivery updates in My Orders.',
  },
  {
    icon: Award01Icon,
    title: '2-Year Coverage',
    description: 'Complimentary warranty & 7-day easy returns included.',
  },
] as const

export default function CheckoutSuccessPage() {
  const [isClearing, setIsClearing] = useState(true)
  const didRunRef = useRef(false)

  useEffect(() => {
    if (didRunRef.current) return
    didRunRef.current = true

    const clearCart = async () => {
      try {
        const response = await fetch('/api/cart/clear', {
          method: 'POST',
        })

        if (response.ok) {
          window.dispatchEvent(new Event('cartUpdated'))
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Error clearing cart:', error)
        }
      } finally {
        setIsClearing(false)
      }
    }

    clearCart()
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-white font-switzer">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="w-full max-w-xl mx-auto text-center">
          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1  text-xs font-medium text-neutral-800 mb-5">
            <HugeiconsIcon
              icon={CheckmarkBadge01Icon}
              className="size-4 fill-blue-500 text-white [&_path:first-child]:stroke-blue-500 [&_path:last-child]:fill-none [&_path:last-child]:stroke-white shrink-0"
            />
            <TextMorph>{isClearing ? 'Confirming order...' : 'Order Confirmed'}</TextMorph>
          </div>

          {/* Two-Tone Heading matching ThreadHome Editorial Grammar */}
          <h1 className="type-h2 text-foreground font-medium tracking-tight mb-2.5 text-balance">
            Thank you for <span className="text-[#75736e]">your order</span>
          </h1>

          <p className="type-body text-[#75736e] max-w-md mx-auto mb-7 text-pretty">
            Your purchase is confirmed. An order confirmation and GST invoice will arrive in your inbox shortly.
          </p>

          {/* Actions (Mobile 2-up grid, Desktop inline) */}
          <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-center gap-2.5 sm:gap-3 max-w-sm sm:max-w-none mx-auto">
            <Button
              asChild
              className="w-full sm:w-auto rounded-[10px] bg-[#27272a] text-white hover:bg-[#3f3f46] px-5 h-10 text-xs sm:text-sm font-medium"
            >
              <Link href="/orders">
                <HugeiconsIcon icon={PackageIcon} className="size-4 shrink-0" />
                <span>View My Orders</span>
              </Link>
            </Button>

            <Button
              asChild
              className="w-full sm:w-auto rounded-[10px] bg-neutral-100 text-foreground hover:bg-neutral-200 border-0 px-5 h-10 text-xs sm:text-sm font-medium"
            >
              <Link href="/products">Continue Shopping</Link>
            </Button>
          </div>
        </div>

        {/* Hairline-Divided Next Steps Strip (No Box Borders) */}
        <div className="w-full max-w-3xl mx-auto mt-10 sm:mt-14 pt-8 border-t border-black/[0.06]">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06]">
            {NEXT_STEPS.map((step) => (
              <div
                key={step.title}
                className="flex sm:flex-col items-start gap-3 sm:gap-2 py-4 sm:py-0 sm:px-6 first:pt-0 last:pb-0 sm:first:pl-0 sm:last:pr-0 text-left"
              >
                <div className="size-8 flex items-center justify-center shrink-0">
                  <HugeiconsIcon icon={step.icon} className="size-6 text-neutral-500" />
                </div>
                <div className="min-w-0">
                  <h2 className="type-small-body font-medium text-foreground mb-0.5">
                    {step.title}
                  </h2>
                  <p className="type-body-12-400 text-[#75736e] leading-relaxed text-pretty">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

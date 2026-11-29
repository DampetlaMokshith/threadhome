'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  CheckmarkCircle01Icon,
  PackageIcon,
  ArrowRight01Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'

export default function CheckoutSuccessPage() {
  const [isClearing, setIsClearing] = useState(true)

  useEffect(() => {
    const clearCart = async () => {
      try {
        // Clear the cart after successful checkout
        const response = await fetch('/api/cart/clear', {
          method: 'POST',
        })

        if (!response.ok) {
          console.error('Failed to clear cart')
        } else {
          // Immediately notify navbar & listeners that the cart has been cleared
          window.dispatchEvent(new Event('cartUpdated'))
        }
      } catch (error) {
        console.error('Error clearing cart:', error)
      } finally {
        window.dispatchEvent(new Event('cartUpdated'))
        setIsClearing(false)
      }
    }

    clearCart()
  }, [])

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <div className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            {/* Success Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
              className="mb-6 inline-block"
            >
              <HugeiconsIcon icon={CheckmarkCircle01Icon} className="h-24 w-24 text-green-600 mx-auto" />
            </motion.div>

            {/* Heading */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-4xl font-medium text-black mb-4"
            >
              Order Placed Successfully!
            </motion.h1>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-lg text-gray-600 mb-8"
            >
              Thank you for your purchase. You will receive an order confirmation email shortly.
            </motion.p>

            {/* Loading state while clearing cart */}
            {isClearing && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-gray-500 mb-8"
              >
                Processing your order...
              </motion.p>
            )}

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex flex-col sm:flex-row gap-4 justify-center"
            >
              <Link href="/orders">
                <Button size="lg" className="bg-black text-white hover:bg-gray-800 group">
                  <HugeiconsIcon icon={PackageIcon} className="mr-2 h-5 w-5" />
                  View My Orders
                  <HugeiconsIcon icon={ArrowRight01Icon} className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>

              <Link href="/products">
                <Button size="lg" variant="outline">
                  Continue Shopping
                </Button>
              </Link>
            </motion.div>

            {/* Additional Info */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="mt-12 p-6 bg-gray-50 border border-gray-200 rounded-[10px]"
            >
              <h3 className="font-medium text-black mb-2">What&apos;s Next?</h3>
              <ul className="text-sm text-gray-600 space-y-2 text-left max-w-md mx-auto">
                <li className="flex items-start gap-2">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>You&apos;ll receive an order confirmation email</span>
                </li>
                <li className="flex items-start gap-2">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>Track your order status in &quot;My Orders&quot;</span>
                </li>
                <li className="flex items-start gap-2">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                  <span>We&apos;ll notify you when your order ships</span>
                </li>
              </ul>
            </motion.div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </div>
  )
}

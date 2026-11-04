'use client'

import { motion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import { CheckmarkCircle01Icon, PackageIcon, ShoppingBag01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useRouter } from 'next/navigation'

interface OrderSuccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function OrderSuccessDialog({ open, onOpenChange }: OrderSuccessDialogProps) {
  const router = useRouter()

  const handleViewOrders = () => {
    onOpenChange(false)
    router.push('/orders')
  }

  const handleContinueShopping = () => {
    onOpenChange(false)
    router.push('/products')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6">
        <DialogHeader>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ 
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: 0.1 
            }}
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100"
          >
            <HugeiconsIcon icon={CheckmarkCircle01Icon} className="h-10 w-10 text-emerald-600" />
          </motion.div>
          <DialogTitle className="text-center text-2xl font-medium tracking-tight text-neutral-900">
            Order Placed Successfully!
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-neutral-500 leading-relaxed">
            Thank you for your purchase. Your order has been confirmed and will be processed shortly.
          </DialogDescription>
        </DialogHeader>

        {/* Order Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="my-3 rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-4"
        >
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center gap-2.5 text-neutral-700">
              <HugeiconsIcon icon={CheckmarkCircle01Icon} className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Order confirmation email sent</span>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-700">
              <HugeiconsIcon icon={PackageIcon} className="h-4 w-4 text-sky-600 shrink-0" />
              <span>You can track your order anytime</span>
            </div>
            <div className="flex items-center gap-2.5 text-neutral-700">
              <HugeiconsIcon icon={ShoppingBag01Icon} className="h-4 w-4 text-neutral-700 shrink-0" />
              <span>Your cart has been cleared</span>
            </div>
          </div>
        </motion.div>

        <DialogFooter className="flex-col sm:flex-col gap-2 mt-2">
          <Button
            onClick={handleViewOrders}
            className="w-full rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 py-5 font-medium active:scale-[0.99] transition-all"
          >
            <HugeiconsIcon icon={PackageIcon} className="mr-2 h-4 w-4" />
            View My Orders
          </Button>
          <Button
            onClick={handleContinueShopping}
            variant="outline"
            className="w-full rounded-xl py-5 font-medium border-neutral-200 text-neutral-800 hover:bg-neutral-50 active:scale-[0.99] transition-all"
          >
            <HugeiconsIcon icon={ShoppingBag01Icon} className="mr-2 h-4 w-4" />
            Continue Shopping
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

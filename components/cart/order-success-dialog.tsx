'use client'

import { motion } from 'framer-motion'
import { CheckCircle2, Package, ShoppingBag } from 'lucide-react'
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
      <DialogContent className="sm:max-w-md">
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
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center bg-green-100"
          >
            <CheckCircle2 className="h-10 w-10 text-green-600" />
          </motion.div>
          <DialogTitle className="text-center text-2xl">
            Order Placed Successfully!
          </DialogTitle>
          <DialogDescription className="text-center text-base">
            Thank you for your purchase. Your order has been confirmed and will be processed shortly.
          </DialogDescription>
        </DialogHeader>

        {/* Order Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="my-4 border border-gray-200 bg-gray-50 p-4"
        >
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <span>Order confirmation email sent</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Package className="h-4 w-4 text-blue-600" />
              <span>You can track your order anytime</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <ShoppingBag className="h-4 w-4 text-purple-600" />
              <span>Your cart has been cleared</span>
            </div>
          </div>
        </motion.div>

        <DialogFooter className="flex-col sm:flex-col gap-2">
          <Button
            onClick={handleViewOrders}
            className="w-full bg-black text-white hover:bg-gray-800"
          >
            <Package className="mr-2 h-4 w-4" />
            View My Orders
          </Button>
          <Button
            onClick={handleContinueShopping}
            variant="outline"
            className="w-full"
          >
            <ShoppingBag className="mr-2 h-4 w-4" />
            Continue Shopping
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getWishlistItems } from '@/lib/supabase/wishlist'
import { getCartItems } from '@/lib/supabase/cart'
import { getUserOrders } from '@/lib/supabase/orders'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { motion, AnimatePresence } from 'framer-motion'

type ItemProps = {
  id: string
  name: string
  product_id: string
  product_handle: string
  image: string
  price: number
  quantity?: number
  variant_id?: string
  order_number?: string
  status?: string
}

const columns = [
  { id: 'wishlist', name: 'Wishlist', color: '#6B7280' },
  { id: 'cart', name: 'Cart', color: '#F59E0B' },
  { id: 'orders', name: 'Orders', color: '#10B981' },
]

interface KanbanDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function KanbanDialog({ open, onOpenChange }: KanbanDialogProps) {
  const [wishlistItems, setWishlistItems] = useState<ItemProps[]>([])
  const [cartItems, setCartItems] = useState<ItemProps[]>([])
  const [orderItems, setOrderItems] = useState<ItemProps[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (open) {
      loadData()
      // Prevent body scroll when dialog is open
      document.body.style.overflow = 'hidden'
    } else {
      // Restore body scroll when dialog is closed
      document.body.style.overflow = 'unset'
    }
    
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [open])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setIsLoading(false)
        return
      }

      // Fetch all data in parallel
      const [wishlistData, cartData, ordersData] = await Promise.all([
        getWishlistItems(),
        getCartItems(),
        getUserOrders(),
      ])

      // Transform wishlist items
      const wishlist: ItemProps[] = wishlistData.map((item) => ({
        id: `wishlist-${item.product_id}`,
        name: item.title,
        product_id: item.product_id,
        product_handle: item.product_handle,
        image: item.image,
        price: item.price,
      }))

      // Transform cart items
      const cart: ItemProps[] = cartData.map((item) => ({
        id: `cart-${item.product_id}`,
        name: item.title,
        product_id: item.product_id,
        product_handle: item.product_id,
        image: item.image,
        price: item.price,
        quantity: item.quantity,
        variant_id: item.variant_id,
      }))

      // Transform order items
      const orders: ItemProps[] = []
      ordersData.forEach((order) => {
        order.items?.forEach((item) => {
          orders.push({
            id: `order-${item.id}`,
            name: item.product_title,
            product_id: item.product_id,
            product_handle: item.product_id,
            image: item.image_url || '',
            price: item.price,
            quantity: item.quantity,
            order_number: order.order_number,
            status: order.status,
          })
        })
      })

      setWishlistItems(wishlist)
      setCartItems(cart)
      setOrderItems(orders)
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop with Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          />

          {/* Kanban Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed inset-4 sm:inset-8 md:inset-12 lg:inset-16 z-50 bg-white shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 border-b bg-white">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-black">Shopping Overview</h2>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="flex-shrink-0"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Content with Scrolling */}
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full px-3 sm:px-6 py-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4">
              {/* Wishlist Column */}
              <div className="flex flex-col bg-gray-50 rounded-lg border border-gray-200 min-h-[400px] max-h-[auto]">
                <div className="flex items-center gap-2 p-4 border-b bg-white rounded-t-lg flex-shrink-0">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: columns[0].color }}
                  />
                  <span className="font-semibold">{columns[0].name}</span>
                  <Badge variant="secondary" className="ml-auto">
                    {wishlistItems.length}
                  </Badge>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-3 space-y-3">
                  {wishlistItems.length === 0 ? (
                    <div className="text-center text-gray-500 text-sm py-8">
                      No items in wishlist
                    </div>
                  ) : (
                    wishlistItems.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md transition-shadow"
                        >
                          <div className="flex gap-3">
                            <div className="relative w-16 h-16 bg-gray-100 rounded border border-gray-200 flex-shrink-0">
                              {item.image && (
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  className="object-contain p-1"
                                />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-black line-clamp-2 mb-1">
                                {item.name}
                              </p>
                              <p className="text-xs font-semibold text-black">
                                ₹{item.price.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Cart Column */}
              <div className="flex flex-col bg-gray-50 rounded-lg border border-gray-200 min-h-[400px] max-h-[auto]">
                <div className="flex items-center gap-2 p-4 border-b bg-white rounded-t-lg flex-shrink-0">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: columns[1].color }}
                  />
                  <span className="font-semibold">{columns[1].name}</span>
                  <Badge variant="secondary" className="ml-auto">
                    {cartItems.length}
                  </Badge>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-3 space-y-3">
                  {cartItems.length === 0 ? (
                    <div className="text-center text-gray-500 text-sm py-8">
                      No items in cart
                    </div>
                  ) : (
                    cartItems.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md transition-shadow"
                        >
                          <div className="flex gap-3">
                            <div className="relative w-16 h-16 bg-gray-100 rounded border border-gray-200 flex-shrink-0">
                              {item.image && (
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  className="object-contain p-1"
                                />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-black line-clamp-2 mb-1">
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-semibold text-black">
                                  ₹{item.price.toLocaleString()}
                                </p>
                                {item.quantity && item.quantity > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    Qty: {item.quantity}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Orders Column */}
              <div className="flex flex-col bg-gray-50 rounded-lg border border-gray-200 min-h-[400px] max-h-[auto]">
                <div className="flex items-center gap-2 p-4 border-b bg-white rounded-t-lg flex-shrink-0">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: columns[2].color }}
                  />
                  <span className="font-semibold">{columns[2].name}</span>
                  <Badge variant="secondary" className="ml-auto">
                    {orderItems.length}
                  </Badge>
                </div>
                <ScrollArea className="flex-1">
                  <div className="p-3 space-y-3">
                  {orderItems.length === 0 ? (
                    <div className="text-center text-gray-500 text-sm py-8">
                      No orders yet
                    </div>
                  ) : (
                    orderItems.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md transition-shadow"
                        >
                          <div className="flex gap-3">
                            <div className="relative w-16 h-16 bg-gray-100 rounded border border-gray-200 flex-shrink-0">
                              {item.image && (
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  fill
                                  className="object-contain p-1"
                                />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-black line-clamp-2 mb-1">
                                {item.name}
                              </p>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-semibold text-black">
                                  ₹{item.price.toLocaleString()}
                                </p>
                                {item.quantity && item.quantity > 1 && (
                                  <Badge variant="outline" className="text-xs">
                                    Qty: {item.quantity}
                                  </Badge>
                                )}
                                {item.order_number && (
                                  <Badge variant="secondary" className="text-xs">
                                    #{item.order_number}
                                  </Badge>
                                )}
                              </div>
                              
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>

          )}
        </ScrollArea>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

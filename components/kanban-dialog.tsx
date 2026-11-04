'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, PackageIcon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getWishlistItems } from '@/lib/supabase/wishlist'
import { getCartItems } from '@/lib/supabase/cart'
import { getUserOrders } from '@/lib/supabase/orders'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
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
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs"
            onClick={() => onOpenChange(false)}
          />

          {/* Kanban Modal Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            className="fixed inset-4 sm:inset-8 md:inset-10 lg:inset-14 z-50 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col font-switzer"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-white flex-shrink-0">
              <div>
                <h2 className="type-title font-medium text-foreground tracking-tight">Shopping Overview</h2>
                <p className="type-body-12 text-muted-foreground mt-0.5">Quick glance across your saved items, active cart, and order history.</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="flex-shrink-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-neutral-100"
                aria-label="Close modal"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="h-5 w-5" />
              </Button>
            </div>

            {/* Content with Scrolling */}
            <div className="flex-1 overflow-hidden bg-neutral-50/40">
              <ScrollArea className="h-full px-4 sm:px-6 py-5">
                {isLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-black border-t-transparent" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-4">
                    {/* Wishlist Column */}
                    <div className="flex flex-col bg-neutral-50/80 rounded-xl border border-gray-200/80 min-h-[460px] overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200/80 bg-white flex-shrink-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: columns[0].color }}
                          />
                          <span className="type-small-body font-medium text-foreground tracking-tight">{columns[0].name}</span>
                        </div>
                        <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-full font-medium">
                          {wishlistItems.length}
                        </span>
                      </div>
                      <ScrollArea className="flex-1">
                        <div className="p-3 space-y-2.5">
                          {wishlistItems.length === 0 ? (
                            <div className="text-center type-small-body-14 text-muted-foreground py-12">
                              No items in wishlist
                            </div>
                          ) : (
                            wishlistItems.map((item) => (
                              <div
                                key={item.id}
                                className="bg-white rounded-xl border border-gray-200/80 p-3 hover:border-gray-300 hover:shadow-xs transition-all duration-150"
                              >
                                <div className="flex gap-3 items-center">
                                  <div className="relative w-16 h-16 bg-neutral-50 rounded-lg border border-gray-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
                                    {item.image ? (
                                      <Image
                                        src={item.image}
                                        alt={item.name}
                                        fill
                                        className="object-contain p-1.5"
                                      />
                                    ) : (
                                      <HugeiconsIcon icon={PackageIcon} className="h-6 w-6 text-gray-300" />
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <p className="type-small-body-14 font-medium text-foreground line-clamp-2 leading-snug mb-1.5">
                                      {item.name}
                                    </p>
                                    <div className="flex items-center justify-between gap-2">
                                      <p className="type-small-body font-medium text-foreground tracking-tight">
                                        ₹{item.price.toLocaleString('en-IN')}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </ScrollArea>
                    </div>

                    {/* Cart Column */}
                    <div className="flex flex-col bg-neutral-50/80 rounded-xl border border-gray-200/80 min-h-[460px] overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200/80 bg-white flex-shrink-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: columns[1].color }}
                          />
                          <span className="type-small-body font-medium text-foreground tracking-tight">{columns[1].name}</span>
                        </div>
                        <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-full font-medium">
                          {cartItems.length}
                        </span>
                      </div>
                      <ScrollArea className="flex-1">
                        <div className="p-3 space-y-2.5">
                          {cartItems.length === 0 ? (
                            <div className="text-center type-small-body-14 text-muted-foreground py-12">
                              No items in cart
                            </div>
                          ) : (
                            cartItems.map((item) => (
                              <div
                                key={item.id}
                                className="bg-white rounded-xl border border-gray-200/80 p-3 hover:border-gray-300 hover:shadow-xs transition-all duration-150"
                              >
                                <div className="flex gap-3 items-center">
                                  <div className="relative w-16 h-16 bg-neutral-50 rounded-lg border border-gray-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
                                    {item.image ? (
                                      <Image
                                        src={item.image}
                                        alt={item.name}
                                        fill
                                        className="object-contain p-1.5"
                                      />
                                    ) : (
                                      <HugeiconsIcon icon={PackageIcon} className="h-6 w-6 text-gray-300" />
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <p className="type-small-body-14 font-medium text-foreground line-clamp-2 leading-snug mb-1.5">
                                      {item.name}
                                    </p>
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                      <p className="type-small-body font-medium text-foreground tracking-tight">
                                        ₹{item.price.toLocaleString('en-IN')}
                                      </p>
                                      {item.quantity && item.quantity > 1 && (
                                        <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-md font-medium">
                                          Qty: {item.quantity}
                                        </span>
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
                    <div className="flex flex-col bg-neutral-50/80 rounded-xl border border-gray-200/80 min-h-[460px] overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200/80 bg-white flex-shrink-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: columns[2].color }}
                          />
                          <span className="type-small-body font-medium text-foreground tracking-tight">{columns[2].name}</span>
                        </div>
                        <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-full font-medium">
                          {orderItems.length}
                        </span>
                      </div>
                      <ScrollArea className="flex-1">
                        <div className="p-3 space-y-2.5">
                          {orderItems.length === 0 ? (
                            <div className="text-center type-small-body-14 text-muted-foreground py-12">
                              No orders yet
                            </div>
                          ) : (
                            orderItems.map((item) => (
                              <div
                                key={item.id}
                                className="bg-white rounded-xl border border-gray-200/80 p-3 hover:border-gray-300 hover:shadow-xs transition-all duration-150"
                              >
                                <div className="flex gap-3 items-center">
                                  <div className="relative w-16 h-16 bg-neutral-50 rounded-lg border border-gray-100 flex-shrink-0 overflow-hidden flex items-center justify-center">
                                    {item.image ? (
                                      <Image
                                        src={item.image}
                                        alt={item.name}
                                        fill
                                        className="object-contain p-1.5"
                                      />
                                    ) : (
                                      <HugeiconsIcon icon={PackageIcon} className="h-6 w-6 text-gray-300" />
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0">
                                    <p className="type-small-body-14 font-medium text-foreground line-clamp-2 leading-snug mb-1.5">
                                      {item.name}
                                    </p>
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                      <p className="type-small-body font-medium text-foreground tracking-tight">
                                        ₹{item.price.toLocaleString('en-IN')}
                                      </p>
                                      <div className="flex items-center gap-1.5">
                                        {item.quantity && item.quantity > 1 && (
                                          <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-md font-medium">
                                            Qty: {item.quantity}
                                          </span>
                                        )}
                                        {item.order_number && (
                                          <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-md font-medium">
                                            {item.order_number.startsWith('#') ? item.order_number : `#${item.order_number}`}
                                          </span>
                                        )}
                                      </div>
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

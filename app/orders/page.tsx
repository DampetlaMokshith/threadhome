'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  PackageIcon,
  ChevronRightIcon,
  Grid02Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { getLoginUrl } from '@/lib/auth-redirect'
import { TextMorph } from '@/components/ui/text-morph'
import { createClient } from '@/lib/supabase/client'
import { KanbanDialog } from '@/components/kanban-dialog'
import { cn } from '@/lib/utils'
import {
  getUserOrders,
  formatOrderStatus,
  formatCurrency,
  formatOrderDate,
  type Order
} from '@/lib/supabase/orders'

const statusColorStyles: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  green: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200/60', dot: 'bg-emerald-500' },
  yellow: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200/60', dot: 'bg-amber-500' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200/60', dot: 'bg-blue-500' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200/60', dot: 'bg-orange-500' },
  red: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200/60', dot: 'bg-rose-500' },
  gray: { bg: 'bg-neutral-50', text: 'text-neutral-700', border: 'border-neutral-200/60', dot: 'bg-neutral-400' },
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [kanbanOpen, setKanbanOpen] = useState(false)

  useEffect(() => {
    const loadOrders = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsAuthenticated(false)
          setIsLoading(false)
          return
        }
        
        setIsAuthenticated(true)
        
        const userOrders = await getUserOrders()
        setOrders(userOrders)
        
        // Trigger automatic image update for any orders without images
        if (userOrders.length > 0) {
          const ordersNeedingImages = userOrders.filter(order => 
            order.items?.some(item => !item.image_url)
          )
          
          if (ordersNeedingImages.length > 0) {
            ordersNeedingImages.forEach(order => {
              fetch('/api/orders/update-images', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: order.id })
              }).catch(() => {})
            })
          }
        }
      } catch {
        // Error handled silently
      } finally {
        setIsLoading(false)
      }
    }

    loadOrders()

    // Listen for auth state changes to reload orders seamlessly
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      loadOrders()
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white font-switzer">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded-[10px] w-1/4 mb-8"></div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 bg-gray-100 rounded-[10px]"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white font-switzer">
      <Navbar />
      
      <motion.main 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-8 sm:pt-10 pb-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="type-h2 text-foreground font-medium tracking-tight mb-1">My Orders</h1>
                <p className="type-small-body-14 text-muted-foreground">View and track your recent orders.</p>
              </div>
              <div className="hidden md:flex items-center gap-3">
                {isAuthenticated && orders.length > 0 && (
                  <Button 
                    variant="outline" 
                    className="rounded-md h-9 text-xs font-medium"
                    onClick={() => setKanbanOpen(true)}
                  >
                    <HugeiconsIcon icon={Grid02Icon} className="mr-2 h-3.5 w-3.5" />
                    Shopping Overview
                  </Button>
                )}
                <Link href="/products">
                  <Button variant="outline" className="rounded-md h-9 text-xs font-medium group">
                    <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </div>
            {/* Mobile Action Buttons */}
            <div className="flex md:hidden gap-2 flex-col sm:flex-row mt-4">
              <Link href="/products" className="flex-1">
                <Button variant="outline" className="group w-full rounded-md h-9 text-xs font-medium">
                  <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                  Continue Shopping
                </Button>
              </Link>
              {isAuthenticated && orders.length > 0 && (
                <Button 
                  variant="outline" 
                  className="flex-1 rounded-md h-9 text-xs font-medium"
                  onClick={() => setKanbanOpen(true)}
                >
                  <HugeiconsIcon icon={Grid02Icon} className="mr-2 h-3.5 w-3.5" />
                  Shopping Overview
                </Button>
              )}
            </div>
          </div>

          {!isAuthenticated ? (
            /* Not Authenticated State */
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-20 bg-neutral-50/50 rounded-2xl border border-gray-100"
            >
              <div className="mb-5">
                <HugeiconsIcon icon={PackageIcon} className="mx-auto h-16 w-16 text-gray-300 stroke-[1.5]" />
              </div>
              <h2 className="type-title font-medium text-foreground tracking-tight mb-2">
                Please sign in to view your orders
              </h2>
              <p className="type-body text-muted-foreground max-w-sm mx-auto mb-6">
                Sign in to your account to review purchase history and track active orders.
              </p>
              <Button
                asChild
                className="rounded-xl bg-black text-white hover:bg-neutral-800 px-6 py-2.5 font-medium cursor-pointer transition-all active:scale-[0.99]"
              >
                <Link href={getLoginUrl('/orders')}>Login</Link>
              </Button>
            </motion.div>
          ) : orders.length === 0 ? (
            /* Empty Orders State */
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-20 bg-neutral-50/50 rounded-2xl border border-gray-100"
            >
              <div className="mb-5">
                <HugeiconsIcon icon={PackageIcon} className="mx-auto h-16 w-16 text-gray-300 stroke-[1.5]" />
              </div>
              <h2 className="type-title font-medium text-foreground tracking-tight mb-2">
                No orders yet
              </h2>
              <p className="type-body text-muted-foreground mb-6 max-w-sm mx-auto">
                Start shopping our curated home appliances and furniture to see your orders here.
              </p>
              <Link href="/products">
                <Button className="bg-black text-white hover:bg-neutral-800 rounded-md">
                  Start Shopping
                </Button>
              </Link>
            </motion.div>
          ) : (
            <>
              {/* Desktop Table View - Hidden on Mobile */}
              <div className="hidden md:block bg-white border border-gray-200/80 rounded-2xl overflow-hidden shadow-xs">
                {/* Table Header: 12-Column Grid Matching Rows */}
                <div className="bg-neutral-50/80 border-b border-gray-200/80 px-6 py-3.5">
                  <div className="grid grid-cols-12 gap-4 items-center text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <div className="col-span-5 text-left">Product & Order ID</div>
                    <div className="col-span-2 text-left">Date</div>
                    <div className="col-span-2 text-left">Status</div>
                    <div className="col-span-2 text-left">Total</div>
                    <div className="col-span-1" />
                  </div>
                </div>

                {/* Table Body */}
                <div className="divide-y divide-gray-100">
                  {orders.map((order, index) => {
                    const paymentStatus = formatOrderStatus(order.financial_status)
                    const style = statusColorStyles[paymentStatus.color] || statusColorStyles.gray
                    const firstItem = order.items?.[0]
                    const itemCount = order.items?.length || 0

                    return (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.2, delay: index * 0.03 }}
                      >
                        <Link href={`/orders/${order.id}`} className="block">
                          <div className="group px-6 py-4 hover:bg-neutral-50/60 transition-colors cursor-pointer">
                            <div className="grid grid-cols-12 gap-4 items-center">
                              {/* Product & Order ID (Col 5) */}
                              <div className="col-span-5">
                                <div className="flex items-center gap-3.5">
                                  {/* Product Images Collage */}
                                  {itemCount > 0 && order.items && order.items.length > 0 ? (
                                    <div className="w-14 h-14 bg-gray-50 rounded-lg border border-gray-100 flex-shrink-0 overflow-hidden relative">
                                      {itemCount === 1 ? (
                                        order.items[0].image_url ? (
                                          <Image
                                            src={order.items[0].image_url}
                                            alt={order.items[0].product_title}
                                            fill
                                            className="object-cover"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center">
                                            <HugeiconsIcon icon={PackageIcon} className="h-5 w-5 text-gray-300" />
                                          </div>
                                        )
                                      ) : itemCount === 2 ? (
                                        <div className="grid grid-cols-2 h-full w-full">
                                          {order.items.slice(0, 2).map((item, idx) => (
                                            <div key={idx} className="relative w-full h-full">
                                              {item.image_url ? (
                                                <Image
                                                  src={item.image_url}
                                                  alt={item.product_title}
                                                  fill
                                                  className="object-cover"
                                                />
                                              ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                  <HugeiconsIcon icon={PackageIcon} className="h-3 w-3 text-gray-300" />
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      ) : itemCount === 3 ? (
                                        <div className="grid grid-rows-2 h-full w-full gap-px">
                                          <div className="grid grid-cols-2 gap-px">
                                            {order.items.slice(0, 2).map((item, idx) => (
                                              <div key={idx} className="relative w-full h-full">
                                                {item.image_url ? (
                                                  <Image
                                                    src={item.image_url}
                                                    alt={item.product_title}
                                                    fill
                                                    className="object-cover"
                                                  />
                                                ) : (
                                                  <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                    <HugeiconsIcon icon={PackageIcon} className="h-2 w-2 text-gray-300" />
                                                  </div>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                          <div className="relative w-full h-full">
                                            {order.items[2]?.image_url ? (
                                              <Image
                                                src={order.items[2].image_url}
                                                alt={order.items[2].product_title}
                                                fill
                                                className="object-cover"
                                              />
                                            ) : (
                                              <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                <HugeiconsIcon icon={PackageIcon} className="h-2 w-2 text-gray-300" />
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="grid grid-cols-2 grid-rows-2 h-full w-full gap-px">
                                          {order.items.slice(0, 4).map((item, idx) => (
                                            <div key={idx} className="relative w-full h-full">
                                              {item.image_url ? (
                                                <Image
                                                  src={item.image_url}
                                                  alt={item.product_title}
                                                  fill
                                                  className="object-cover"
                                                />
                                              ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                  <HugeiconsIcon icon={PackageIcon} className="h-2 w-2 text-gray-300" />
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="w-14 h-14 bg-gray-50 rounded-lg border border-gray-100 flex-shrink-0 flex items-center justify-center">
                                      <HugeiconsIcon icon={PackageIcon} className="h-5 w-5 text-gray-300" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <p className="type-small-body font-medium text-foreground tracking-tight">
                                        {order.order_number}
                                      </p>
                                      <span className="type-body-12-400 text-muted-foreground font-normal px-2 py-0.5 bg-neutral-100 rounded-md">
                                        <TextMorph>{itemCount}</TextMorph> {itemCount !== 1 ? 'items' : 'item'}
                                      </span>
                                    </div>
                                    <p className="type-small-body-14 text-muted-foreground truncate">
                                      {firstItem?.product_title || 'Order'}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Date (Col 2) */}
                              <div className="col-span-2">
                                <p className="type-small-body-14 text-muted-foreground">
                                  {formatOrderDate(order.order_date)}
                                </p>
                              </div>

                              {/* Status (Col 2) */}
                              <div className="col-span-2">
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
                                    style.bg,
                                    style.text,
                                    style.border
                                  )}
                                >
                                  <span className={cn("size-1.5 rounded-full", style.dot)} />
                                  {paymentStatus.label}
                                </span>
                              </div>

                              {/* Total (Col 2 - text-left) */}
                              <div className="col-span-2 text-left">
                                <p className="type-small-body font-medium text-foreground tracking-tight tabular-nums">
                                  <TextMorph>{formatCurrency(order.total_amount, order.currency)}</TextMorph>
                                </p>
                              </div>

                              {/* Action (Col 1 - flex justify-end) */}
                              <div className="col-span-1 flex justify-end">
                                <HugeiconsIcon icon={ChevronRightIcon} className="h-4 w-4 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-all duration-150" />
                              </div>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    )
                  })}
                </div>
              </div>

              {/* Mobile Card View - Shown on Mobile Only */}
              <div className="md:hidden space-y-3">
                {orders.map((order, index) => {
                  const paymentStatus = formatOrderStatus(order.financial_status)
                  const style = statusColorStyles[paymentStatus.color] || statusColorStyles.gray
                  const firstItem = order.items?.[0]
                  const itemCount = order.items?.length || 0

                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: index * 0.03 }}
                    >
                      <Link href={`/orders/${order.id}`}>
                        <div className="bg-white border border-gray-200/80 rounded-xl p-4 shadow-xs hover:border-gray-300 transition-colors">
                          <div className="flex gap-3 mb-3.5">
                            {/* Product Images Collage */}
                            {itemCount > 0 && order.items && order.items.length > 0 ? (
                              <div className="w-18 h-18 bg-gray-50 rounded-lg border border-gray-100 flex-shrink-0 overflow-hidden relative">
                                {itemCount === 1 ? (
                                  order.items[0].image_url ? (
                                    <Image
                                      src={order.items[0].image_url}
                                      alt={order.items[0].product_title}
                                      fill
                                      className="object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <HugeiconsIcon icon={PackageIcon} className="h-6 w-6 text-gray-300" />
                                    </div>
                                  )
                                ) : (
                                  <div className="grid grid-cols-2 grid-rows-2 h-full w-full gap-px">
                                    {order.items.slice(0, 4).map((item, idx) => (
                                      <div key={idx} className="relative w-full h-full">
                                        {item.image_url ? (
                                          <Image
                                            src={item.image_url}
                                            alt={item.product_title}
                                            fill
                                            className="object-cover"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                            <HugeiconsIcon icon={PackageIcon} className="h-2.5 w-2.5 text-gray-300" />
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="w-18 h-18 bg-gray-50 rounded-lg border border-gray-100 flex-shrink-0 flex items-center justify-center">
                                <HugeiconsIcon icon={PackageIcon} className="h-6 w-6 text-gray-300" />
                              </div>
                            )}

                            {/* Order Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="type-small-body font-medium text-foreground tracking-tight">
                                  {order.order_number}
                                </p>
                                <span className="type-body-12-400 text-muted-foreground font-normal px-2 py-0.5 bg-neutral-100 rounded-md">
                                  <TextMorph>{itemCount}</TextMorph> {itemCount !== 1 ? 'items' : 'item'}
                                </span>
                              </div>
                              <p className="type-small-body-14 text-muted-foreground truncate mb-2">
                                {firstItem?.product_title || 'Order'}
                              </p>
                              <div>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
                                    style.bg,
                                    style.text,
                                    style.border
                                  )}
                                >
                                  <span className={cn("size-1.5 rounded-full", style.dot)} />
                                  {paymentStatus.label}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Date and Total */}
                          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                            <p className="type-body-12-400 text-muted-foreground">
                              {formatOrderDate(order.order_date)}
                            </p>
                            <p className="type-small-body font-medium text-foreground tracking-tight tabular-nums">
                              <TextMorph>{formatCurrency(order.total_amount, order.currency)}</TextMorph>
                            </p>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </motion.main>

      {/* Kanban Dialog */}
      <KanbanDialog open={kanbanOpen} onOpenChange={setKanbanOpen} />
      <Footer />
    </div>
  )
}

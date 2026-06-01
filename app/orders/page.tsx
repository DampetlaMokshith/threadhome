'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Package, ChevronRight, LayoutGrid } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { KanbanDialog } from '@/components/kanban-dialog'
import {
  getUserOrders,
  formatOrderStatus,
  formatCurrency,
  formatOrderDate,
  type Order
} from '@/lib/supabase/orders'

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
        // This ensures images are fetched even if webhook failed
        if (userOrders.length > 0) {
          const ordersNeedingImages = userOrders.filter(order => 
            order.items?.some(item => !item.image_url)
          )
          
          if (ordersNeedingImages.length > 0) {
            // Trigger background image fetch for each order
            ordersNeedingImages.forEach(order => {
              fetch('/api/orders/update-images', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId: order.id })
              }).catch(() => {
                // Silent fail - images will be fetched on next visit
              })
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
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200  w-1/4 mb-8"></div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 bg-gray-200 "></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <motion.main 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-[140px] pb-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-4xl font-bold text-black mb-2">My Orders</h1>
                <p className="text-gray-600 font-semibold">View and track your recent orders.</p>
              </div>
              <div className="hidden md:flex gap-2">
                <Link href="/products">
                  <Button variant="outline" className="group">
                    <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </div>
            {/* Mobile Buttons */}
            <div className="flex md:hidden gap-2 flex-col sm:flex-row">
              <Link href="/products" className="flex-1">
                <Button variant="outline" className="group w-full">
                  <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                  Continue Shopping
                </Button>
              </Link>
              {isAuthenticated && orders.length > 0 && (
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setKanbanOpen(true)}
                >
                  <LayoutGrid className="mr-2 h-4 w-4" />
                  View Overall
                </Button>
              )}
            </div>
          </div>

          {!isAuthenticated ? (
            /* Not Authenticated State */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-16"
            >
              <div className="mb-6">
                <Package className="mx-auto h-24 w-24 text-gray-300" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Please sign in to view your orders
              </h2>
              <p className="text-gray-600 mb-6">
                Sign in to track and manage your orders
              </p>
            </motion.div>
          ) : orders.length === 0 ? (
            /* Empty Orders State */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-16"
            >
              <div className="mb-6">
                <Package className="mx-auto h-24 w-24 text-gray-300" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                No orders yet
              </h2>
              <p className="text-gray-600 mb-6">
                Start shopping to see your orders here
              </p>
              <Link href="/products">
                <Button className="bg-black text-white hover:bg-gray-800">
                  Start Shopping
                </Button>
              </Link>
            </motion.div>
          ) : (
            <>
              {/* Desktop Table View - Hidden on Mobile */}
              <div className="hidden md:block bg-white border border-gray-200 overflow-hidden">
                {/* Table Header */}
                <div className="bg-gray-50 border-b border-gray-200 px-6 py-4">
                  <div className="grid grid-cols-12 gap-4 text-sm font-semibold text-gray-700 uppercase tracking-wider">
                    <div className="col-span-4">Product & Order ID</div>
                    <div className="col-span-2">Date</div>
                    <div className="col-span-2">Status</div>
                    <div className="col-span-3 flex items-center justify-between">
                      <span>Total</span>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="ml-4 text-xs"
                        onClick={() => setKanbanOpen(true)}
                      >
                        <LayoutGrid className="mr-1 h-3 w-3" />
                        View Overall
                      </Button>
                    </div>
                    
                  </div>
                </div>

                {/* Table Body */}
                <div className="divide-y divide-gray-200">
                  {orders.map((order, index) => {
                    const paymentStatus = formatOrderStatus(order.financial_status)
                    const firstItem = order.items?.[0]
                    const itemCount = order.items?.length || 0

                    return (
                      <motion.div
                        key={order.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                      >
                        <Link href={`/orders/${order.id}`}>
                          <div className="group px-6 py-4 hover:bg-gray-50 transition-colors cursor-pointer">
                            <div className="grid grid-cols-12 gap-4 items-center">
                              {/* Product & Order ID */}
                              <div className="col-span-4">
                                <div className="flex items-center gap-3">
                                  {/* Product Images Collage */}
                                  {itemCount > 0 && order.items && order.items.length > 0 ? (
                                    <div className="w-14 h-14 bg-gray-100 flex-shrink-0 overflow-hidden relative">
                                      {itemCount === 1 ? (
                                        // Single image
                                        order.items[0].image_url ? (
                                          <Image
                                            src={order.items[0].image_url}
                                            alt={order.items[0].product_title}
                                            fill
                                            className="object-cover"
                                            unoptimized
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center">
                                            <Package className="h-6 w-6 text-gray-400" />
                                          </div>
                                        )
                                      ) : itemCount === 2 ? (
                                        // Two images side by side
                                        <div className="grid grid-cols-2 h-full w-full">
                                          {order.items.slice(0, 2).map((item, idx) => (
                                            <div key={idx} className="relative w-full h-full">
                                              {item.image_url ? (
                                                <Image
                                                  src={item.image_url}
                                                  alt={item.product_title}
                                                  fill
                                                  className="object-cover"
                                                  unoptimized
                                                />
                                              ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                  <Package className="h-3 w-3 text-gray-300" />
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      ) : itemCount === 3 ? (
                                        // Three images: 2 top, 1 bottom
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
                                                    unoptimized
                                                  />
                                                ) : (
                                                  <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                    <Package className="h-2 w-2 text-gray-300" />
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
                                                unoptimized
                                              />
                                            ) : (
                                              <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                <Package className="h-2 w-2 text-gray-300" />
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      ) : (
                                        // 4+ images: 2x2 grid
                                        <div className="grid grid-cols-2 grid-rows-2 h-full w-full gap-px">
                                          {order.items.slice(0, 4).map((item, idx) => (
                                            <div key={idx} className="relative w-full h-full">
                                              {item.image_url ? (
                                                <Image
                                                  src={item.image_url}
                                                  alt={item.product_title}
                                                  fill
                                                  className="object-cover"
                                                  unoptimized
                                                />
                                              ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                                  <Package className="h-2 w-2 text-gray-300" />
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="w-14 h-14 bg-gray-100 flex-shrink-0 flex items-center justify-center">
                                      <Package className="h-6 w-6 text-gray-400" />
                                    </div>
                                  )}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <p className="font-semibold text-black">
                                        {order.order_number}
                                      </p>
                                      <span className="text-xs text-gray-500 font-medium px-2 py-0.5 bg-gray-100 ">
                                        {itemCount} {itemCount !== 1 ? 'items' : 'item'}
                                      </span>
                                    </div>
                                    <p className="text-sm text-gray-500 truncate">
                                      {firstItem?.product_title || 'Order'}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              {/* Date */}
                              <div className="col-span-2">
                                <p className="text-sm text-gray-900">
                                  {formatOrderDate(order.order_date)}
                                </p>
                              </div>

                              {/* Status */}
                              <div className="col-span-2">
                                <Badge
                                  variant="secondary"
                                  className={`
                                    ${paymentStatus.color === 'green' ? 'bg-green-100 text-green-800' : ''}
                                    ${paymentStatus.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' : ''}
                                    ${paymentStatus.color === 'blue' ? 'bg-blue-100 text-blue-800' : ''}
                                    ${paymentStatus.color === 'orange' ? 'bg-orange-100 text-orange-800' : ''}
                                    ${paymentStatus.color === 'red' ? 'bg-red-100 text-red-800' : ''}
                                    ${paymentStatus.color === 'gray' ? 'bg-gray-100 text-gray-800' : ''}
                                  `}
                                >
                                  {paymentStatus.label}
                                </Badge>
                              </div>

                              {/* Total */}
                              <div className="col-span-3">
                                <p className="font-bold text-black">
                                  {formatCurrency(order.total_amount, order.currency)}
                                </p>
                              </div>

                              {/* Action */}
                              <div className="col-span-1 flex justify-end">
                                <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-black group-hover:translate-x-1 transition-all duration-200" />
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
                  const firstItem = order.items?.[0]
                  const itemCount = order.items?.length || 0

                  return (
                    <motion.div
                      key={order.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                    >
                      <Link href={`/orders/${order.id}`}>
                        <div className="bg-white border border-gray-200 p-4 hover:shadow-md transition-shadow">
                          <div className="flex gap-3 mb-3">
                            {/* Product Images Collage */}
                            {itemCount > 0 && order.items && order.items.length > 0 ? (
                              <div className="w-20 h-20 bg-gray-100 flex-shrink-0 overflow-hidden relative">
                                {itemCount === 1 ? (
                                  order.items[0].image_url ? (
                                    <Image
                                      src={order.items[0].image_url}
                                      alt={order.items[0].product_title}
                                      fill
                                      className="object-cover"
                                      unoptimized
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <Package className="h-8 w-8 text-gray-400" />
                                    </div>
                                  )
                                ) : itemCount === 2 ? (
                                  <div className="grid grid-cols-2 h-full w-full gap-0.5">
                                    {order.items.slice(0, 2).map((item, idx) => (
                                      <div key={idx} className="relative w-full h-full">
                                        {item.image_url ? (
                                          <Image
                                            src={item.image_url}
                                            alt={item.product_title}
                                            fill
                                            className="object-cover"
                                            unoptimized
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                            <Package className="h-4 w-4 text-gray-300" />
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                ) : itemCount === 3 ? (
                                  <div className="grid grid-rows-2 h-full w-full gap-0.5">
                                    <div className="grid grid-cols-2 gap-0.5">
                                      {order.items.slice(0, 2).map((item, idx) => (
                                        <div key={idx} className="relative w-full h-full">
                                          {item.image_url ? (
                                            <Image
                                              src={item.image_url}
                                              alt={item.product_title}
                                              fill
                                              className="object-cover"
                                              unoptimized
                                            />
                                          ) : (
                                            <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                              <Package className="h-3 w-3 text-gray-300" />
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
                                          unoptimized
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                          <Package className="h-3 w-3 text-gray-300" />
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="grid grid-cols-2 grid-rows-2 h-full w-full gap-0.5">
                                    {order.items.slice(0, 4).map((item, idx) => (
                                      <div key={idx} className="relative w-full h-full">
                                        {item.image_url ? (
                                          <Image
                                            src={item.image_url}
                                            alt={item.product_title}
                                            fill
                                            className="object-cover"
                                            unoptimized
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                            <Package className="h-3 w-3 text-gray-300" />
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="w-20 h-20 bg-gray-100 flex-shrink-0 flex items-center justify-center">
                                <Package className="h-8 w-8 text-gray-400" />
                              </div>
                            )}

                            {/* Order Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between mb-1">
                                <div>
                                  <p className="font-semibold text-black text-base">
                                    {order.order_number}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {firstItem?.product_title || 'Order'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs text-gray-500 font-medium px-2 py-1 bg-gray-100">
                                  {itemCount} {itemCount !== 1 ? 'items' : 'item'}
                                </span>
                                <Badge
                                  variant="secondary"
                                  className={`text-xs
                                    ${paymentStatus.color === 'green' ? 'bg-green-100 text-green-800' : ''}
                                    ${paymentStatus.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' : ''}
                                    ${paymentStatus.color === 'blue' ? 'bg-blue-100 text-blue-800' : ''}
                                    ${paymentStatus.color === 'orange' ? 'bg-orange-100 text-orange-800' : ''}
                                    ${paymentStatus.color === 'red' ? 'bg-red-100 text-red-800' : ''}
                                    ${paymentStatus.color === 'gray' ? 'bg-gray-100 text-gray-800' : ''}
                                  `}
                                >
                                  {paymentStatus.label}
                                </Badge>
                              </div>
                            </div>
                          </div>

                          {/* Date and Total */}
                          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                            <p className="text-sm text-gray-500">
                              {formatOrderDate(order.order_date)}
                            </p>
                            <p className="font-bold text-black text-lg">
                              {formatCurrency(order.total_amount, order.currency)}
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

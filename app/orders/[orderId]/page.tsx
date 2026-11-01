'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { use } from 'react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Package, MapPin, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  getOrderById,
  formatOrderStatus,
  formatFulfillmentStatus,
  formatCurrency,
  formatOrderDate,
  getEstimatedDeliveryDate,
  type Order
} from '@/lib/supabase/orders'

export default function OrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const resolvedParams = use(params)
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadOrder = async () => {
      try {
        const orderData = await getOrderById(resolvedParams.orderId)
        setOrder(orderData)
      } catch (error) {
        console.error('Error loading order:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadOrder()
  }, [resolvedParams.orderId])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200  w-1/3 mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  <div className="h-64 bg-gray-200 "></div>
                  <div className="h-48 bg-gray-200 "></div>
                </div>
                <div className="h-96 bg-gray-200 "></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center py-16">
              <Package className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Order not found
              </h2>
              <p className="text-gray-600 mb-6">
                This order doesn&apos;t exist or you don&apos;t have permission to view it
              </p>
              <Link href="/orders">
                <Button variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Orders
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const paymentStatus = formatOrderStatus(order.financial_status)
  const fulfillmentStatus = formatFulfillmentStatus(order.fulfillment_status)
  const estimatedDelivery = getEstimatedDeliveryDate(order.order_date)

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
            <Link href="/orders">
              <Button variant="ghost" className="mb-4 group ">
                <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                Back to Orders
              </Button>
            </Link>
            
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-semibold text-black mb-2">
                  Order {order.order_number}
                </h1>
                <p className="text-gray-600">
                  Placed on {formatOrderDate(order.order_date)} • ID: {order.shopify_order_id.substring(0,20)}
                </p>
              </div>
              <div className="flex gap-2">
                <Badge
                  variant="secondary"
                  className={`
                    ${paymentStatus.color === 'green' ? 'bg-green-100 text-green-800' : ''}
                    ${paymentStatus.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' : ''}
                    ${paymentStatus.color === 'blue' ? 'bg-blue-100 text-blue-800' : ''}
                    ${paymentStatus.color === 'orange' ? 'bg-orange-100 text-orange-800' : ''}
                    ${paymentStatus.color === 'red' ? 'bg-red-100 text-red-800' : ''}
                  `}
                >
                  {paymentStatus.label}
                </Badge>
                <Badge
                  variant="secondary"
                  className={`
                    ${fulfillmentStatus.color === 'green' ? 'bg-green-100 text-green-800' : ''}
                    ${fulfillmentStatus.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' : ''}
                    ${fulfillmentStatus.color === 'orange' ? 'bg-orange-100 text-orange-800' : ''}
                  `}
                >
                  {fulfillmentStatus.label}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Side - Order Details (Unified Box) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-2 bg-gray-50 border border-gray-200"
            >
              {/* Delivery Estimate */}
              <div className="p-6">
                <h3 className="font-semibold text-black mb-2">Delivery Estimate</h3>
                <p className="text-2xl font-semibold text-black">{estimatedDelivery}</p>
              </div>

              <Separator />

              {/* Status Notice */}
              {order.fulfillment_status === 'unfulfilled' && (
                <>
                  <div className="p-6">
                    <h3 className="font-semibold text-black mb-1">Status Notice</h3>
                    <p className="text-sm text-gray-600">
                      Your order is currently being processed by our warehouse team. You will receive an automated email notification once your order ships.
                    </p>
                  </div>
                  <Separator />
                </>
              )}

              {/* Items Ordered */}
              <div className="p-6">
                <h2 className="text-xl font-semibold text-black mb-4">Items Ordered</h2>
                <div className="space-y-4">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex gap-4 pb-4 border-b border-gray-200 last:border-0 last:pb-0">
                      {/* Product Image */}
                      <div className="w-20 h-20 bg-gray-100 flex-shrink-0 relative overflow-hidden">
                        {item.image_url ? (
                          <Image
                            src={item.image_url}
                            alt={item.product_title}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-8 w-8 text-gray-400" />
                          </div>
                        )}
                      </div>
                      
                      {/* Product Details */}
                      <div className="flex-1">
                        <h3 className="font-semibold text-black mb-1">{item.product_title}</h3>
                        {item.variant_title && (
                          <p className="text-sm text-gray-600 mb-1">{item.variant_title}</p>
                        )}
                        <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                        {item.sku && (
                          <p className="text-xs text-gray-400 mt-1">SKU: {item.sku}</p>
                        )}
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <p className="font-semibold text-black">
                          {formatCurrency(item.total, order.currency)}
                        </p>
                        <p className="text-sm text-gray-500">
                          {formatCurrency(item.price, order.currency)} each
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Addresses */}
              <div className="grid grid-cols-1 md:grid-cols-2">
                {/* Shipping Address */}
                {order.shipping_address && (
                  <div className="p-6 border-r border-gray-200">
                    <div className="flex items-center gap-2 mb-4">
                      <MapPin className="h-5 w-5 text-black" />
                      <h3 className="font-semibold text-black">Shipping Address</h3>
                    </div>
                    <div className="text-sm text-gray-700 space-y-1">
                      <p className="font-medium text-black">{order.shipping_address.name || order.customer_name}</p>
                      <p>{order.shipping_address.address1}</p>
                      {order.shipping_address.address2 && <p>{order.shipping_address.address2}</p>}
                      <p>
                        {order.shipping_address.city}, {order.shipping_address.province || order.shipping_address.province_code} {order.shipping_address.zip}
                      </p>
                      <p>{order.shipping_address.country}</p>
                      {order.customer_phone && <p className="pt-2">{order.customer_phone}</p>}
                    </div>
                  </div>
                )}

                {/* Billing Address */}
                {order.billing_address && (
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-black">
                        <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
                        <path d="M17 2a3 3 0 0 1 3 3v16a1 1 0 0 1 -1.555 .832l-2.318 -1.545l-1.42 1.42a1 1 0 0 1 -1.32 .083l-.094 -.083l-1.293 -1.292l-1.293 1.292a1 1 0 0 1 -1.32 .083l-.094 -.083l-1.421 -1.42l-2.317 1.545l-.019 .012l-.054 .03l-.028 .017l-.054 .023l-.05 .023l-.049 .015l-.06 .019l-.052 .009l-.057 .011l-.084 .006l-.026 .003h-.022l-.049 -.003h-.039l-.013 -.003h-.016l-.041 -.008l-.038 -.005l-.015 -.005l-.018 -.002l-.034 -.011l-.04 -.01l-.019 -.007l-.015 -.004l-.029 -.013l-.04 -.015l-.021 -.011l-.013 -.005l-.028 -.016l-.036 -.018l-.014 -.01l-.018 -.01l-.038 -.027l-.022 -.014l-.01 -.009l-.02 -.014l-.045 -.041l-.012 -.008l-.024 -.024l-.035 -.039l-.02 -.02l-.007 -.011l-.011 -.012l-.032 -.045l-.02 -.025l-.012 -.019l-.03 -.054l-.017 -.028l-.023 -.054l-.023 -.05a1 1 0 0 1 -.034 -.108l-.01 -.057l-.01 -.053l-.009 -.132v-16a3 3 0 0 1 3 -3zm-2 4h-6c-1.287 0 -1.332 1.864 -.133 1.993l.133 .007h1a2 2 0 0 1 1.732 1h-2.732a1 1 0 1 0 0 2l2.732 .001a2 2 0 0 1 -1.732 .999h-1c-.89 0 -1.337 1.077 -.707 1.707l3 3a1 1 0 0 0 1.414 0l.083 -.094a1 1 0 0 0 -.083 -1.32l-1.484 -1.485l.113 -.037a4.01 4.01 0 0 0 2.538 -2.77l1.126 -.001a1 1 0 0 0 0 -2h-1.126a4 4 0 0 0 -.33 -.855l-.079 -.145h1.535a1 1 0 0 0 1 -1l-.007 -.117a1 1 0 0 0 -.993 -.883" />
                      </svg>
                      <h3 className="font-semibold text-black">Billing Address</h3>
                    </div>
                    <div className="text-sm text-gray-700 space-y-1">
                      <p className="font-medium text-black">{order.billing_address.name || order.customer_name}</p>
                      <p>{order.billing_address.address1}</p>
                      {order.billing_address.address2 && <p>{order.billing_address.address2}</p>}
                      <p>
                        {order.billing_address.city}, {order.billing_address.province || order.billing_address.province_code} {order.billing_address.zip}
                      </p>
                      <p>{order.billing_address.country}</p>
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              {/* Payment Method */}
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <h3 className="font-semibold text-black">Payment Method</h3>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-8 bg-gray-100 flex items-center justify-center">
                    <CreditCard className="h-5 w-5 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium text-black">
                      {paymentStatus.label === 'Paid' ? 'Payment Completed' : 'Payment Pending'}
                    </p>
                    <p className="text-sm text-gray-600">Status: {paymentStatus.label}</p>
                  </div>
                </div>
              </div>

              {/* Order Note */}
              {order.note && (
                <>
                  <Separator />
                  <div className="p-6">
                    <h3 className="font-semibold text-black mb-2">Order Note</h3>
                    <p className="text-sm text-gray-700">{order.note}</p>
                  </div>
                </>
              )}
            </motion.div>

            {/* Right Side - Order Summary */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.2 }}
                className="bg-white border border-gray-200 p-6 sticky top-24"
              >
                <h2 className="text-xl font-semibold text-black mb-6">Order Summary</h2>

                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-gray-700">
                    <span>Subtotal</span>
                    <span className="font-medium">
                      {formatCurrency(order.subtotal_amount, order.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between text-gray-700">
                    <span>Shipping</span>
                    <span className="font-medium text-green-600">
                      {order.shipping_amount === 0 
                        ? 'Free' 
                        : formatCurrency(order.shipping_amount, order.currency)
                      }
                    </span>
                  </div>

                  <div className="flex justify-between text-gray-700">
                    <span>Tax</span>
                    <span className="font-medium">
                      {formatCurrency(order.tax_amount, order.currency)}
                    </span>
                  </div>

                  {order.discount_amount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span className="font-medium">
                        -{formatCurrency(order.discount_amount, order.currency)}
                      </span>
                    </div>
                  )}

                  <Separator />

                  <div className="flex justify-between text-lg font-semibold text-black">
                    <span>Total</span>
                    <span>{formatCurrency(order.total_amount, order.currency)}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>Secure Order via Shopify</span>
                  </div>
                </div>

                <div className="mt-3">
                  <p className="text-xs text-black text-left">
                    Order ID: {order.id.substring(0, 40)}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.main>
      <Footer />
    </div>
  )
}

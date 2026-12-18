'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { use } from 'react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { sound } from '@/lib/sound'
import {
  ArrowLeft01Icon,
  Cancel01Icon,
  PackageIcon,
  Location01Icon,
  CreditCard as CreditCardIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { TextMorph } from '@/components/ui/text-morph'
import { Separator } from '@/components/ui/separator'
import { CreditCardGlass } from '@/components/ui/credit-card-glass'
import { OrderStatusTimeline } from '@/components/orders/order-status-timeline'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'
import {
  getOrderById,
  formatOrderStatus,
  formatFulfillmentStatus,
  formatCurrency,
  formatOrderDate,
  getEstimatedDeliveryDate,
  type Order
} from '@/lib/supabase/orders'

/** Resolves a clean customer display name for the payment card from order & profile metadata. */
function resolveCardholderName(order: Order, user: User | null): string {
  const candidates = [
    order.billing_address?.name,
    order.shipping_address?.name,
    order.customer_name,
    typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '',
    typeof user?.user_metadata?.name === 'string' ? user.user_metadata.name : '',
    [user?.user_metadata?.first_name, user?.user_metadata?.last_name]
      .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
      .join(' '),
  ]

  for (const raw of candidates) {
    const normalized = (raw || '').replace(/\s+/g, ' ').trim()
    if (normalized && normalized.toLowerCase() !== 'customer') {
      return normalized
    }
  }

  const emailSource = order.customer_email || user?.email || ''
  const emailPrefix = emailSource.split('@')[0]?.replace(/[._-]+/g, ' ').trim()
  return emailPrefix || 'ThreadHome Member'
}

/** Generates deterministic masked proxy card digits & expiry from order metadata (non-sensitive display). */
function deriveProxyCardDetails(order: Order): { cardNumber: string; expiryDate: string } {
  const seed = order.shopify_order_id || order.order_number || order.id
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  const last4 = String(1000 + (hash % 9000))

  const parsedDate = new Date(order.order_date)
  const month = Number.isNaN(parsedDate.getTime())
    ? '09'
    : String(parsedDate.getUTCMonth() + 1).padStart(2, '0')
  const expYear = Number.isNaN(parsedDate.getTime())
    ? '29'
    : String((parsedDate.getUTCFullYear() + 3) % 100).padStart(2, '0')

  return {
    cardNumber: `4532 •••• •••• ${last4}`,
    expiryDate: `${month}/${expYear}`,
  }
}

const statusColorStyles: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  green: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200/60', dot: 'bg-emerald-500' },
  yellow: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200/60', dot: 'bg-amber-500' },
  blue: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200/60', dot: 'bg-blue-500' },
  orange: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200/60', dot: 'bg-orange-500' },
  red: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200/60', dot: 'bg-rose-500' },
  gray: { bg: 'bg-neutral-50', text: 'text-neutral-700', border: 'border-neutral-200/60', dot: 'bg-neutral-400' },
}

function OrderItemThumbnail({
  imageUrl,
  alt,
}: {
  imageUrl?: string | null
  alt: string
}) {
  const [imgFailed, setImgFailed] = useState(false)

  useEffect(() => {
    setImgFailed(false)
  }, [imageUrl])

  if (!imageUrl || imgFailed) {
    return <HugeiconsIcon icon={PackageIcon} className="h-7 w-7 text-gray-300" />
  }

  return (
    <Image
      src={imageUrl}
      alt={alt}
      fill
      sizes="72px"
      className="object-contain p-1"
      onError={() => setImgFailed(true)}
    />
  )
}

export default function OrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const resolvedParams = use(params)
  const [order, setOrder] = useState<Order | null>(null)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadOrder = async () => {
      try {
        const supabase = createClient()
        const [orderData, authResult] = await Promise.all([
          getOrderById(resolvedParams.orderId),
          supabase.auth.getUser(),
        ])
        setOrder(orderData)
        setCurrentUser(authResult.data?.user ?? null)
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
      <div className="min-h-screen bg-white font-switzer">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded-[10px] w-1/3 mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px] gap-6 xl:gap-8">
                <div className="space-y-4">
                  <div className="h-64 bg-gray-100 rounded-[10px]"></div>
                  <div className="h-48 bg-gray-100 rounded-[10px]"></div>
                </div>
                <div className="space-y-6">
                  <div className="h-64 bg-gray-100 rounded-[10px]"></div>
                  <div className="h-64 bg-gray-100 rounded-[10px]"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white font-switzer">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <EmptyState
              icon={PackageIcon}
              titlePrimary="Order"
              titleMuted="not found"
              description="This order doesn't exist or you don't have permission to view it."
              action={{
                label: 'Back to Orders',
                href: '/orders',
                icon: ArrowLeft01Icon,
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  const paymentStatus = formatOrderStatus(order.financial_status)
  const fulfillmentStatus = formatFulfillmentStatus(order.fulfillment_status)
  const estimatedDelivery = getEstimatedDeliveryDate(order.order_date)
  const payStyle = statusColorStyles[paymentStatus.color] || statusColorStyles.gray
  const fulfillStyle = statusColorStyles[fulfillmentStatus.color] || statusColorStyles.gray
  const cardholderName = resolveCardholderName(order, currentUser)
  const proxyCard = deriveProxyCardDetails(order)
  const isCancelled = Boolean(order.cancelled_at) || (order.financial_status || '').toLowerCase() === 'voided'

  return (
    <div className="min-h-screen bg-white font-switzer">
      <Navbar />
      
      <motion.main 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-8 sm:pt-10 pb-28 lg:pb-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <Link href="/orders" onClick={() => sound.back()}>
              <Button variant="ghost" className="mb-3 group rounded-md h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground">
                <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-1.5 h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                Back to Orders
              </Button>
            </Link>
            
            <div className="flex items-start sm:items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <h1 className="type-h2 text-foreground font-medium tracking-tight mb-1">
                  Order {order.order_number}
                </h1>
                <p className="type-small-body-14 text-muted-foreground">
                  Placed on {formatOrderDate(order.order_date)} • ID: {order.shopify_order_id.substring(0, 20)}
                </p>
              </div>
              <div className="flex items-center justify-end gap-1.5 sm:gap-2 flex-wrap shrink-0 pt-0.5 sm:pt-0">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-medium border",
                    payStyle.bg,
                    payStyle.text,
                    payStyle.border
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", payStyle.dot)} />
                  <TextMorph>{paymentStatus.label}</TextMorph>
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-medium border",
                    fulfillStyle.bg,
                    fulfillStyle.text,
                    fulfillStyle.border
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", fulfillStyle.dot)} />
                  <TextMorph>{fulfillmentStatus.label}</TextMorph>
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px] gap-6 xl:gap-8 items-start">
            {/* Left Side - Order Details */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="min-w-0 bg-neutral-50/70 border border-gray-200/80 rounded-[10px] overflow-hidden shadow-xs"
            >
              {/* Delivery Estimate & Order Status Timeline */}
              <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-gray-100 bg-white border-b border-gray-100">
                <div className="md:col-span-5 p-6 flex flex-col justify-between gap-5">
                  <div>
                    <p className="type-body-12 text-muted-foreground uppercase tracking-wider mb-1">
                      Delivery Estimate
                    </p>
                    <p className="type-title font-medium text-foreground tracking-tight tabular-nums">
                      {isCancelled ? 'Cancelled' : estimatedDelivery}
                    </p>
                    {!isCancelled && (
                      <p className="text-xs text-muted-foreground mt-1.5">
                        Complimentary insured dispatch across India
                      </p>
                    )}
                  </div>

                  {isCancelled ? (
                    <div className="rounded-md bg-rose-50/70 border border-rose-200/60 p-4">
                      <h3 className="type-small-body font-medium text-rose-950 mb-1">Order Cancelled</h3>
                      <p className="type-small-body-14 text-rose-800/90">
                        {order.cancel_reason || 'This order was cancelled and will not be dispatched.'}
                      </p>
                    </div>
                  ) : order.fulfillment_status === 'unfulfilled' ? (
                    <div className="rounded-md bg-amber-50/70 border border-amber-200/60 p-4">
                      <h3 className="type-small-body font-medium text-amber-950 mb-1">Processing Order</h3>
                      <p className="type-small-body-14 text-amber-800/90">
                        Your order is currently being prepared and packed by our warehouse team. You will receive an automated tracking notification once dispatched.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-md bg-emerald-50/60 border border-emerald-200/60 p-4">
                      <h3 className="type-small-body font-medium text-emerald-950 mb-1">Dispatched</h3>
                      <p className="type-small-body-14 text-emerald-800/90">
                        Your shipment is on the way. OTP verification applies upon delivery handover.
                      </p>
                    </div>
                  )}
                </div>

                <div className="md:col-span-7 p-6">
                  <div className="flex items-center justify-between gap-2 mb-5">
                    <p className="type-body-12 text-muted-foreground uppercase tracking-wider">
                      Order Progress
                    </p>
                  
                  </div>
                  <OrderStatusTimeline
                    order={order}
                    estimatedDelivery={estimatedDelivery}
                  />
                </div>
              </div>

              {/* Items Ordered */}
              <div className="p-6 bg-white">
                <h2 className="type-large-body font-medium text-foreground tracking-tight mb-4">Items Ordered</h2>
                <div className="space-y-4">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex gap-4 pb-4 border-b border-gray-100 last:border-0 last:pb-0 items-center">
                      {/* Product Image */}
                      <div className="w-18 h-18 bg-neutral-50 flex-shrink-0 relative overflow-hidden flex items-center justify-center">
                        <OrderItemThumbnail imageUrl={item.image_url} alt={item.product_title} />
                      </div>
                      
                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <h3 className="type-small-body font-medium text-foreground leading-snug mb-1 truncate">{item.product_title}</h3>
                        {item.variant_title && (
                          <p className="type-body-12 text-muted-foreground mb-1">{item.variant_title}</p>
                        )}
                        <span className="type-body-12-400 text-muted-foreground bg-neutral-100 px-2 py-0.5 rounded-md font-medium tabular-nums">
                          Qty: {item.quantity}
                        </span>
                        {item.sku && (
                          <p className="text-[11px] text-gray-400 mt-1">SKU: {item.sku}</p>
                        )}
                      </div>

                      {/* Price */}
                      <div className="text-right flex-shrink-0">
                        <p className="type-small-body font-medium text-foreground tracking-tight tabular-nums">
                          {formatCurrency(item.total, order.currency)}
                        </p>
                        <p className="type-body-12-400 text-muted-foreground tabular-nums">
                          {formatCurrency(item.price, order.currency)} each
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Addresses */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100 bg-white">
                {/* Shipping Address */}
                {order.shipping_address && (
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <HugeiconsIcon icon={Location01Icon} className="h-4 w-4 text-foreground" />
                      <h3 className="type-small-body font-medium text-foreground tracking-tight">Shipping Address</h3>
                    </div>
                    <div className="type-small-body-14 text-muted-foreground space-y-1">
                      <p className="font-medium text-foreground">{order.shipping_address.name || order.customer_name}</p>
                      <p>{order.shipping_address.address1}</p>
                      {order.shipping_address.address2 && <p>{order.shipping_address.address2}</p>}
                      <p>
                        {order.shipping_address.city}, {order.shipping_address.province || order.shipping_address.province_code} {order.shipping_address.zip}
                      </p>
                      <p>{order.shipping_address.country}</p>
                      {order.customer_phone && <p className="pt-1.5 text-foreground">{order.customer_phone}</p>}
                    </div>
                  </div>
                )}

                {/* Billing Address */}
                {order.billing_address && (
                  <div className="p-6">
                    <div className="flex items-center gap-2 mb-3">
                      <HugeiconsIcon icon={CreditCardIcon} className="h-4 w-4 text-foreground" />
                      <h3 className="type-small-body font-medium text-foreground tracking-tight">Billing Address</h3>
                    </div>
                    <div className="type-small-body-14 text-muted-foreground space-y-1">
                      <p className="font-medium text-foreground">{order.billing_address.name || order.customer_name}</p>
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

              {/* Order Note */}
              {order.note && (
                <>
                  <Separator />
                  <div className="p-6 bg-white">
                    <h3 className="type-small-body font-medium text-foreground tracking-tight mb-1.5">Order Note</h3>
                    <p className="type-small-body-14 text-muted-foreground">{order.note}</p>
                  </div>
                </>
              )}
            </motion.div>

            {/* Right Side - Order Summary & Payment Card (Desktop only; Mobile uses bottom drawer) */}
            <div className="hidden lg:block min-w-0 space-y-6 lg:sticky lg:top-20 xl:top-24">
              <motion.div
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.15 }}
                className="bg-white  p-5 xl:p-6 "
              >
                <h2 className="type-large-body font-medium text-foreground tracking-tight mb-5">Order Summary</h2>

                <div className="space-y-3.5 mb-5 text-sm">
                  <div className="flex justify-between type-small-body-14 text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatCurrency(order.subtotal_amount, order.currency)}
                    </span>
                  </div>

                  <div className="flex justify-between type-small-body-14 text-muted-foreground">
                    <span>Shipping</span>
                    <span className="font-medium text-emerald-600">
                      {order.shipping_amount === 0 
                        ? 'Free' 
                        : formatCurrency(order.shipping_amount, order.currency)
                      }
                    </span>
                  </div>

                  <div className="flex justify-between type-small-body-14 text-muted-foreground">
                    <span>Tax</span>
                    <span className="font-medium text-foreground tabular-nums">
                      {formatCurrency(order.tax_amount, order.currency)}
                    </span>
                  </div>

                  {order.discount_amount > 0 && (
                    <div className="flex justify-between type-small-body-14 text-emerald-600">
                      <span>Discount</span>
                      <span className="font-medium tabular-nums">
                        -{formatCurrency(order.discount_amount, order.currency)}
                      </span>
                    </div>
                  )}

                  <Separator />

                  <div className="flex justify-between type-small-body font-medium text-foreground pt-1">
                    <span>Total</span>
                    <span className="tabular-nums text-base">
                      <TextMorph>{formatCurrency(order.total_amount, order.currency)}</TextMorph>
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <svg className="h-4 w-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span>Secure Checkout via Shopify</span>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.22 }}
                className="bg-white p-5 xl:p-6 "
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="type-large-body font-medium text-foreground tracking-tight">
                    Payment Card
                  </h2>
                  
                </div>

                <CreditCardGlass
                  className="mx-auto"
                  holderName={cardholderName}
                  cardNumber={proxyCard.cardNumber}
                  expiryDate={proxyCard.expiryDate}
                  tier="Platinum"
                />

                
              </motion.div>
            </div>
          </div>

          {/* Mobile Fixed Bottom Summary Bar with Drawer matching /cart */}
          <div className="lg:hidden">
            <Drawer>
              <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-neutral-200 z-40 px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.06)]">
                <div className="flex items-center justify-between gap-3 max-w-2xl mx-auto">
                  <div className="flex flex-col text-left py-0.5 min-w-0 shrink-0">
                    <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider">
                      Order Summary
                    </span>
                    <span className="text-base sm:text-lg font-medium text-neutral-900 tabular-nums whitespace-nowrap">
                      <TextMorph>{formatCurrency(order.total_amount, order.currency)}</TextMorph>
                    </span>
                  </div>

                  <div className="flex-1 min-w-[140px] max-w-[200px] sm:max-w-[230px]">
                    <DrawerTrigger asChild>
                      <Button
                        type="button"
                        className="w-full h-11 px-[22px] rounded-[14px] bg-[#27272a] text-[#f5f5f5] hover:bg-[#3f3f46] text-[15px] font-medium"
                      >
                        <HugeiconsIcon icon={CreditCardIcon} className="size-4" />
                        <span>Summary &amp; Card</span>
                      </Button>
                    </DrawerTrigger>
                  </div>
                </div>
              </div>

              <DrawerContent className="max-h-[85dvh] bg-white rounded-t-[24px] font-switzer">
                <div className="mx-auto w-full max-w-lg sm:max-w-xl flex flex-col max-h-[85dvh]">
                  <DrawerHeader className="text-left pb-3 pt-4 px-5 border-b border-neutral-100 flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <DrawerTitle className="text-lg font-medium tracking-tight text-neutral-900">
                        Order Summary
                      </DrawerTitle>
                      <DrawerClose asChild>
                        <button
                          type="button"
                          className="hidden sm:inline-flex p-1 rounded-full text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
                          aria-label="Close summary"
                        >
                          <HugeiconsIcon icon={Cancel01Icon} className="h-5 w-5" />
                        </button>
                      </DrawerClose>
                    </div>
                    <DrawerDescription className="text-xs text-neutral-500">
                      Order {order.order_number} • {formatOrderDate(order.order_date)}
                    </DrawerDescription>
                  </DrawerHeader>

                  <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span className="font-medium text-foreground tabular-nums">
                          {formatCurrency(order.subtotal_amount, order.currency)}
                        </span>
                      </div>

                      <div className="flex justify-between text-muted-foreground">
                        <span>Shipping</span>
                        <span className="font-medium text-emerald-600">
                          {order.shipping_amount === 0
                            ? 'Free'
                            : formatCurrency(order.shipping_amount, order.currency)}
                        </span>
                      </div>

                      <div className="flex justify-between text-muted-foreground">
                        <span>Tax</span>
                        <span className="font-medium text-foreground tabular-nums">
                          {formatCurrency(order.tax_amount, order.currency)}
                        </span>
                      </div>

                      {order.discount_amount > 0 && (
                        <div className="flex justify-between text-emerald-600">
                          <span>Discount</span>
                          <span className="font-medium tabular-nums">
                            -{formatCurrency(order.discount_amount, order.currency)}
                          </span>
                        </div>
                      )}

                      <Separator />

                      <div className="flex justify-between font-medium text-foreground pt-1">
                        <span>Total</span>
                        <span className="tabular-nums text-base">
                          {formatCurrency(order.total_amount, order.currency)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-gray-100">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="text-base font-medium text-foreground tracking-tight">
                          Payment Card
                        </h3>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[10px] text-[11px] font-medium border shrink-0',
                            payStyle.bg,
                            payStyle.text,
                            payStyle.border
                          )}
                        >
                          <span className={cn('size-1.5 rounded-full', payStyle.dot)} />
                          {paymentStatus.label}
                        </span>
                      </div>

                      <CreditCardGlass
                        className="mx-auto"
                        holderName={cardholderName}
                        cardNumber={proxyCard.cardNumber}
                        expiryDate={proxyCard.expiryDate}
                        tier="Platinum"
                      />

                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-4 pb-2">
                        <svg className="h-4 w-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                        <span>Secure Checkout via Shopify</span>
                      </div>
                    </div>
                  </div>
                </div>
              </DrawerContent>
            </Drawer>
          </div>
        </div>
      </motion.main>
      <Footer />
    </div>
  )
}

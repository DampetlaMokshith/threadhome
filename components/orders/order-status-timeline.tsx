'use client'

import { HugeiconsIcon } from '@hugeicons/react'
import { Tick01Icon } from '@hugeicons/core-free-icons'
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from '@/components/reui/timeline'
import { formatOrderDate, type Order } from '@/lib/supabase/orders'

export interface OrderTimelineStep {
  id: number
  date: string
  title: string
  description: string
}

export function getOrderTimelineState(
  order: Order,
  estimatedDelivery: string
): { activeStep: number; steps: OrderTimelineStep[] } {
  const financial = (order.financial_status || '').toLowerCase()
  const fulfillment = (order.fulfillment_status || '').toLowerCase()
  const status = (order.status || '').toLowerCase()
  const isCancelled = Boolean(order.cancelled_at) || financial === 'voided'

  const isPaymentConfirmed = [
    'paid',
    'authorized',
    'partially_paid',
    'partially_refunded',
    'refunded',
  ].includes(financial)

  const isDispatched =
    fulfillment === 'fulfilled' ||
    fulfillment === 'partial' ||
    status === 'shipped' ||
    status === 'delivered'

  const isDelivered = status === 'delivered'

  let activeStep = 1
  if (!isCancelled) {
    if (isPaymentConfirmed) activeStep = 2
    if (isPaymentConfirmed && isDispatched) activeStep = 3
    if (isPaymentConfirmed && isDelivered) activeStep = 4
  }

  const placedDate = formatOrderDate(order.order_date)
  const paymentDate = isPaymentConfirmed
    ? formatOrderDate(order.processed_at || order.order_date)
    : 'Awaiting confirmation'
  const shippedDate = isCancelled
    ? formatOrderDate(order.cancelled_at || order.updated_at || order.order_date)
    : isDispatched
      ? formatOrderDate(order.updated_at || order.processed_at || order.order_date)
      : 'Pending dispatch'

  const steps: OrderTimelineStep[] = [
    {
      id: 1,
      date: placedDate,
      title: 'Order Placed',
      description: `Order ${order.order_number} has been received and queued for warehouse handling.`,
    },
    {
      id: 2,
      date: isCancelled ? 'Cancelled' : paymentDate,
      title: isCancelled ? 'Order Cancelled' : 'Payment Confirmed',
      description: isCancelled
        ? order.cancel_reason || 'This order was cancelled before dispatch.'
        : isPaymentConfirmed
          ? 'Transaction verified via Shopify Checkout. Preparing items for shipment.'
          : 'Waiting for payment verification before warehouse dispatch.',
    },
    {
      id: 3,
      date: isCancelled ? '—' : shippedDate,
      title: fulfillment === 'partial' ? 'Partially Shipped' : 'Shipped',
      description: isDispatched
        ? 'Your package is on its way with insured white-glove tracking.'
        : 'Preparing for express insured dispatch from our warehouse.',
    },
    {
      id: 4,
      date: isCancelled ? '—' : isDelivered ? shippedDate : `Est. ${estimatedDelivery}`,
      title: 'Delivered',
      description: isDelivered
        ? 'Order delivered and signed for at your property.'
        : 'Scheduled handover with OTP and signature verification.',
    },
  ]

  return { activeStep, steps }
}

interface OrderStatusTimelineProps {
  order: Order
  estimatedDelivery: string
}

export function OrderStatusTimeline({
  order,
  estimatedDelivery,
}: OrderStatusTimelineProps) {
  const { activeStep, steps } = getOrderTimelineState(order, estimatedDelivery)

  return (
    <Timeline value={activeStep} className="w-full max-w-md font-switzer">
      {steps.map((item) => (
        <TimelineItem
          key={item.id}
          step={item.id}
          className="group-data-[orientation=vertical]/timeline:ms-10 group-data-[orientation=vertical]/timeline:not-last:pb-5"
        >
          <TimelineHeader>
            <TimelineSeparator className="group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.5rem-0.25rem)] group-data-[orientation=vertical]/timeline:translate-y-6.5" />
            <TimelineDate className="tabular-nums">
              {item.date}
            </TimelineDate>
            <TimelineTitle className="text-[14px] font-medium tracking-tight text-foreground">
              {item.title}
            </TimelineTitle>
            <TimelineIndicator className="group-data-completed/timeline-item:bg-primary group-data-completed/timeline-item:text-primary-foreground flex size-6 items-center justify-center bg-white group-data-completed/timeline-item:border-none group-data-[orientation=vertical]/timeline:-left-7 transition-colors">
              <HugeiconsIcon icon={Tick01Icon} className="size-3.5 group-not-data-completed/timeline-item:hidden" strokeWidth={2.5} />
            </TimelineIndicator>
          </TimelineHeader>
          <TimelineContent className="text-[13px] leading-relaxed text-muted-foreground">
            {item.description}
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  )
}

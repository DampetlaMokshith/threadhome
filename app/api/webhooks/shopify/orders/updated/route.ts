import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import {
  deriveOrderStatus,
  processShopifyOrderWebhook,
  verifyWebhookRequest,
  type ShopifyWebhookOrderPayload,
} from '@/lib/shopify/order-webhook'

export async function POST(request: NextRequest) {
  try {
    const verified = await verifyWebhookRequest<ShopifyWebhookOrderPayload>(request)
    if (!verified.ok) {
      return verified.response
    }

    const orderData = verified.payload
    const supabase = await getServerSupabaseClient()
    const shopifyOrderId = orderData.id.toString()

    const { data: existingOrder, error: findError } = await supabase
      .from('orders')
      .select('id')
      .eq('shopify_order_id', shopifyOrderId)
      .maybeSingle()

    if (findError) {
      throw new Error(`Failed to look up order: ${findError.message}`)
    }

    if (!existingOrder) {
      const created = await processShopifyOrderWebhook(orderData)
      return NextResponse.json({
        success: true,
        message: 'Order updated successfully',
        data: { orderId: created.orderId },
      })
    }

    const now = new Date().toISOString()
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .update({
        status: deriveOrderStatus(orderData),
        fulfillment_status: orderData.fulfillment_status || 'unfulfilled',
        financial_status: orderData.financial_status || 'pending',
        payment_status: orderData.financial_status || 'pending',
        cancelled_at: orderData.cancelled_at ?? null,
        cancel_reason: orderData.cancel_reason ?? null,
        shopify_updated_at: orderData.updated_at || now,
        updated_at: now,
      })
      .eq('id', existingOrder.id)
      .select('id')
      .single()

    if (orderError || !order) {
      throw new Error(`Failed to update order: ${orderError?.message || 'Unknown error'}`)
    }

    return NextResponse.json({
      success: true,
      message: 'Order updated successfully',
      data: { orderId: order.id },
    })
  } catch (error) {
    console.error('[Shopify Orders/Updated Webhook] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

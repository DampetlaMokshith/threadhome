import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import {
  findPublicUserByEmail,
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
      .select('id, order_number, user_id')
      .eq('shopify_order_id', shopifyOrderId)
      .maybeSingle()

    if (findError) {
      throw new Error(`Failed to look up order: ${findError.message}`)
    }

    // Out-of-order webhook delivery: create the full order record if orders/paid arrives first
    if (!existingOrder) {
      const created = await processShopifyOrderWebhook(
        {
          ...orderData,
          financial_status: orderData.financial_status || 'paid',
        },
        { clearFullCart: true }
      )

      return NextResponse.json({
        success: true,
        message: 'Order payment processed successfully',
        data: {
          orderId: created.orderId,
          orderNumber: created.orderNumber,
          cartCleared: true,
        },
      })
    }

    const userId =
      existingOrder.user_id ||
      (await findPublicUserByEmail(orderData.email || orderData.customer?.email, supabase))

    let itemsCleared = 0
    let cartCleared = false

    if (userId) {
      const { data: deletedItems, error: cartError } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .select('id')

      cartCleared = !cartError
      itemsCleared = deletedItems?.length || 0
    }

    const now = new Date().toISOString()
    const { data: updatedOrder, error: orderError } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        financial_status: orderData.financial_status || 'paid',
        status: 'completed',
        shopify_updated_at: orderData.updated_at || now,
        updated_at: now,
      })
      .eq('id', existingOrder.id)
      .select('id, order_number')
      .single()

    if (orderError || !updatedOrder) {
      throw new Error(`Failed to update order payment status: ${orderError?.message || 'Unknown error'}`)
    }

    return NextResponse.json({
      success: true,
      message: 'Order payment processed successfully',
      data: {
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.order_number,
        cartCleared,
        itemsCleared,
      },
    })
  } catch (error) {
    console.error('[Shopify Orders/Paid Webhook] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    )
  }
}

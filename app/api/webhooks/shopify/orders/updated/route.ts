import { NextRequest, NextResponse } from 'next/server'
import { verifyShopifyWebhook } from '@/lib/shopify'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import type { ShopifyOrderUpdateWebhook } from '@/types/shopify'

export async function POST(request: NextRequest) {
  try {
    // Get raw body for HMAC verification
    const body = await request.text()
    const hmacHeader = request.headers.get('x-shopify-hmac-sha256')

    if (!hmacHeader) {
      return NextResponse.json(
        { success: false, error: 'Missing HMAC header' },
        { status: 401 }
      )
    }

    // Verify webhook authenticity
    const isValid = verifyShopifyWebhook(body, hmacHeader)

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid HMAC signature' },
        { status: 401 }
      )
    }

    // Parse the order data
    const orderData: ShopifyOrderUpdateWebhook = JSON.parse(body)

    // Get server Supabase client
    const supabase = await getServerSupabaseClient()

    // Update order in Supabase
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .update({
        status: orderData.fulfillment_status || 'pending',
        payment_status: orderData.financial_status,
        updated_at: orderData.updated_at,
      })
      .eq('shopify_order_id', orderData.id.toString())
      .select()
      .single()

    if (orderError) {
      console.error('Error updating order:', orderError)
      return NextResponse.json(
        { success: false, error: 'Failed to update order' },
        { status: 500 }
      )
    }

    console.log('Order updated successfully:', order?.id)

    return NextResponse.json({
      success: true,
      message: 'Order updated successfully',
      data: { orderId: order?.id },
    })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { verifyShopifyWebhook } from '@/lib/shopify'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import type { ShopifyOrderPaidWebhook } from '@/types/shopify'

/**
 * Shopify Order Payment Webhook Handler
 * 
 * This endpoint is triggered when a customer completes payment for an order.
 * It performs the following actions:
 * 1. Verifies the webhook HMAC signature for security
 * 2. Identifies the user by their email address
 * 3. Clears all items from the user's shopping cart
 * 4. Updates the order payment status to 'paid'
 * 
 * @requires SHOPIFY_WEBHOOK_SECRET - For HMAC verification
 * @requires Supabase service role access - For user and cart operations
 */
export async function POST(request: NextRequest) {
  console.log('🔔 [Shopify Webhook] Order payment webhook received')
  
  try {
    // Step 1: Extract raw body and HMAC header for verification
    const body = await request.text()
    const hmacHeader = request.headers.get('x-shopify-hmac-sha256')

    // Log webhook details for debugging
    console.log('📋 [Webhook Details]', {
      timestamp: new Date().toISOString(),
      contentLength: body.length,
      hasHmac: !!hmacHeader,
    })

    // Step 2: Validate HMAC header presence
    if (!hmacHeader) {
      console.error('❌ [Security] HMAC header missing')
      return NextResponse.json(
        { success: false, error: 'Missing HMAC header' },
        { status: 401 }
      )
    }

    // Step 3: Verify webhook authenticity using HMAC signature
    const isValid = verifyShopifyWebhook(body, hmacHeader)

    if (!isValid) {
      console.error('❌ [Security] Invalid HMAC signature')
      return NextResponse.json(
        { success: false, error: 'Invalid HMAC signature' },
        { status: 401 }
      )
    }

    console.log('✅ [Security] HMAC signature verified')

    // Step 4: Parse the order data from Shopify
    const orderData: ShopifyOrderPaidWebhook = JSON.parse(body)

    console.log('📦 [Order Data]', {
      orderId: orderData.id,
      orderNumber: orderData.order_number,
      email: orderData.email,
      totalPrice: orderData.total_price,
      currency: orderData.currency,
      financialStatus: orderData.financial_status,
      lineItemsCount: orderData.line_items?.length || 0,
    })

    // Step 5: Get Supabase client with service role (bypasses RLS)
    const supabase = await getServerSupabaseClient()

    // Step 6: Find user by email address
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id')
      .eq('email', orderData.email)
      .single()

    if (userError || !user) {
      console.error('❌ [User Lookup] User not found:', {
        email: orderData.email,
        error: userError?.message,
      })
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      )
    }

    console.log('👤 [User Found]', {
      userId: user.id,
      email: orderData.email,
    })

    // Step 7: Clear user's cart items
    // This ensures the cart is empty after successful payment
    const { data: deletedItems, error: cartError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)
      .select('id')

    if (cartError) {
      console.error('⚠️ [Cart Clear] Failed to clear cart:', cartError.message)
      // Don't fail the webhook - cart clearing is not critical
    } else {
      console.log('🛒 [Cart Cleared]', {
        userId: user.id,
        itemsDeleted: deletedItems?.length || 0,
      })
    }

    // Step 8: Update order payment status in database
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .update({
        payment_status: 'paid',
        financial_status: orderData.financial_status,
        updated_at: orderData.updated_at,
      })
      .eq('shopify_order_id', orderData.id.toString())
      .select('id, order_number, user_id, payment_status')
      .single()

    if (orderError) {
      console.error('❌ [Order Update] Failed to update order:', orderError.message)
      return NextResponse.json(
        { success: false, error: 'Failed to update order payment status' },
        { status: 500 }
      )
    }

    console.log('✅ [Order Updated] Payment status updated successfully', {
      orderId: order.id,
      orderNumber: order.order_number,
      userId: order.user_id,
      paymentStatus: order.payment_status,
    })

    // Step 9: Return success response to Shopify
    return NextResponse.json({
      success: true,
      message: 'Order payment processed successfully',
      data: {
        orderId: order.id,
        orderNumber: order.order_number,
        cartCleared: !cartError,
        itemsCleared: deletedItems?.length || 0,
      },
    })
    
  } catch (error) {
    console.error('💥 [Fatal Error] Webhook processing failed:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    })
    
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      },
      { status: 500 }
    )
  }
}

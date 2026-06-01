import { NextRequest, NextResponse } from 'next/server'
import { verifyShopifyWebhook } from '@/lib/shopify'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import type { ShopifyOrderCreateWebhook } from '@/types/shopify'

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
    const orderData: ShopifyOrderCreateWebhook = JSON.parse(body)

    // Get server Supabase client (with service role)
    const supabase = await getServerSupabaseClient()

    // Find or create user by email
    let userId: string

    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', orderData.email)
      .single()

    if (existingUser) {
      userId = existingUser.id
    } else {
      // Create new user record
      const { data: newUser, error: userError } = await supabase
        .from('users')
        .insert({
          email: orderData.email,
          created_at: new Date().toISOString(),
        })
        .select('id')
        .single()

      if (userError || !newUser) {
        console.error('Error creating user:', userError)
        return NextResponse.json(
          { success: false, error: 'Failed to create user' },
          { status: 500 }
        )
      }

      userId = newUser.id
    }

    // Insert order into Supabase
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: userId,
        shopify_order_id: orderData.id.toString(),
        order_number: orderData.order_number.toString(),
        total_amount: parseFloat(orderData.total_price),
        currency: orderData.currency,
        status: orderData.fulfillment_status || 'pending',
        payment_status: orderData.financial_status,
        created_at: orderData.created_at,
        updated_at: orderData.updated_at,
      })
      .select()
      .single()

    if (orderError || !order) {
      console.error('Error creating order:', orderError)
      return NextResponse.json(
        { success: false, error: 'Failed to create order' },
        { status: 500 }
      )
    }

    // Insert order items
    const orderItems = orderData.line_items.map((item) => ({
      order_id: order.id,
      product_id: item.product_id.toString(),
      product_title: item.title,
      quantity: item.quantity,
      price: parseFloat(item.price),
      total: parseFloat(item.price) * item.quantity,
    }))

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      console.error('Error creating order items:', itemsError)
      // Order is created but items failed - log but don't fail the webhook
    }

    // Save billing address
    if (orderData.billing_address) {
      const { error: billingError } = await supabase
        .from('addresses')
        .insert({
          user_id: userId,
          type: 'billing',
          full_name: `${orderData.billing_address.first_name} ${orderData.billing_address.last_name}`,
          phone: orderData.billing_address.phone || '',
          address_line1: orderData.billing_address.address1,
          address_line2: orderData.billing_address.address2 || null,
          city: orderData.billing_address.city,
          state: orderData.billing_address.province,
          postal_code: orderData.billing_address.zip,
          country: orderData.billing_address.country,
        })

      if (billingError) {
        console.error('Error saving billing address:', billingError)
      }
    }

    // Save shipping address
    if (orderData.shipping_address) {
      const { error: shippingError } = await supabase
        .from('addresses')
        .insert({
          user_id: userId,
          type: 'shipping',
          full_name: `${orderData.shipping_address.first_name} ${orderData.shipping_address.last_name}`,
          phone: orderData.shipping_address.phone || '',
          address_line1: orderData.shipping_address.address1,
          address_line2: orderData.shipping_address.address2 || null,
          city: orderData.shipping_address.city,
          state: orderData.shipping_address.province,
          postal_code: orderData.shipping_address.zip,
          country: orderData.shipping_address.country,
        })

      if (shippingError) {
        console.error('Error saving shipping address:', shippingError)
      }
    }

    console.log('Order created successfully:', order.id)

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: { orderId: order.id },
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

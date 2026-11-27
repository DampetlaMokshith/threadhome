import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { verifyShopifyWebhook } from '@/lib/shopify'
import { updateOrderItemImages } from '@/lib/orders/update-order-images'

// Initialize Supabase client with service role for server-side operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

const SHOPIFY_WEBHOOK_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET || ''

/**
 * Map Shopify order to Supabase format
 */
interface ShopifyAddress {
  name?: string
  address1: string
  address2?: string
  city: string
  province?: string
  province_code?: string
  zip: string
  country: string
  phone?: string
}

interface ShopifyLineItemProperty {
  name: string
  value: string
}

interface ShopifyOrder {
  id: number
  email: string
  name: string
  order_number: number
  financial_status: string
  fulfillment_status: string | null
  total_price: string
  subtotal_price: string
  total_tax: string
  total_shipping_price_set?: {
    shop_money: {
      amount: string
    }
  }
  total_discounts: string
  currency: string
  customer: {
    id: number
    email: string
    first_name: string
    last_name: string
    phone: string | null
  }
  shipping_address: ShopifyAddress | null
  billing_address: ShopifyAddress | null
  line_items: Array<{
    id: number
    product_id: number
    variant_id: number
    title: string
    variant_title: string | null
    quantity: number
    price: string
    sku: string | null
    vendor: string | null
    product_type: string | null
    properties: ShopifyLineItemProperty[]
    fulfillment_status: string | null
    image?: {
      src: string
    }
  }>
  note: string | null
  tags: string
  created_at: string
  updated_at: string
  processed_at: string | null
  cancelled_at: string | null
  cancel_reason: string | null
}

/**
 * Find or create user by email in Supabase
 */
async function findOrCreateUser(email: string) {
  const normalizedEmail = email.trim().toLowerCase()

  // Fast indexed lookup in public.users first
  const { data: existingPublicUser } = await supabase
    .from('users')
    .select('id')
    .ilike('email', normalizedEmail)
    .maybeSingle()

  if (existingPublicUser) {
    return existingPublicUser.id
  }

  // Paginated lookup in auth.users when no public.users row exists yet
  let authUser: { id: string; email?: string } | undefined
  for (let page = 1; ; page++) {
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers({
      page,
      perPage: 1000,
    })
    if (authError || !authUsers?.users?.length) break

    authUser = authUsers.users.find(
      (u) => u.email?.toLowerCase() === normalizedEmail
    )
    if (authUser || authUsers.users.length < 1000) break
  }

  if (authUser) {
    await supabase
      .from('users')
      .insert({
        id: authUser.id,
        email: normalizedEmail,
      })

    return authUser.id
  }

  // Create a new user in public.users (guest checkout user)
  const { data: newUser, error: createError } = await supabase
    .from('users')
    .insert({
      email: normalizedEmail,
    })
    .select()
    .single()

  if (createError) {
    throw new Error(`Failed to create user: ${createError.message}`)
  }

  return newUser.id
}

/**
 * Process Shopify order webhook
 */
async function processOrder(shopifyOrder: ShopifyOrder) {
  try {
    // Find or create user
    const customerName = `${shopifyOrder.customer?.first_name || ''} ${shopifyOrder.customer?.last_name || ''}`.trim() || 'Guest'
    
    const userId = await findOrCreateUser(
      shopifyOrder.email || shopifyOrder.customer?.email
    )

    // Check if order already exists
    const { data: existingOrder, error: checkError } = await supabase
      .from('orders')
      .select('id')
      .eq('shopify_order_id', shopifyOrder.id.toString())
      .single()
    
    if (checkError && checkError.code !== 'PGRST116') {
      // Error checking existing order
    }
    const orderData = {
      user_id: userId,
      shopify_order_id: shopifyOrder.id.toString(),
      order_number: shopifyOrder.name,
      customer_email: shopifyOrder.email || shopifyOrder.customer?.email,
      customer_name: customerName,
      customer_phone: shopifyOrder.customer?.phone,
      total_amount: parseFloat(shopifyOrder.total_price),
      subtotal_amount: parseFloat(shopifyOrder.subtotal_price),
      tax_amount: parseFloat(shopifyOrder.total_tax),
      shipping_amount: parseFloat(shopifyOrder.total_shipping_price_set?.shop_money?.amount || '0'),
      discount_amount: parseFloat(shopifyOrder.total_discounts || '0'),
      currency: shopifyOrder.currency,
      financial_status: shopifyOrder.financial_status,
      fulfillment_status: shopifyOrder.fulfillment_status || 'unfulfilled',
      status: shopifyOrder.financial_status === 'paid' ? 'completed' : 'pending',
      payment_status: shopifyOrder.financial_status,
      shipping_address: shopifyOrder.shipping_address,
      billing_address: shopifyOrder.billing_address,
      line_items: shopifyOrder.line_items,
      note: shopifyOrder.note,
      tags: shopifyOrder.tags,
      order_date: shopifyOrder.created_at,
      processed_at: shopifyOrder.processed_at,
      cancelled_at: shopifyOrder.cancelled_at,
      cancel_reason: shopifyOrder.cancel_reason,
      shopify_created_at: shopifyOrder.created_at,
      shopify_updated_at: shopifyOrder.updated_at,
      updated_at: new Date().toISOString()
    }

    let orderId: string

    if (existingOrder) {
      const { error: updateError } = await supabase
        .from('orders')
        .update(orderData)
        .eq('id', existingOrder.id)

      if (updateError) {
        throw updateError
      }

      orderId = existingOrder.id
    } else {
      const { data: newOrder, error: insertError } = await supabase
        .from('orders')
        .insert(orderData)
        .select()
        .single()

      if (insertError) {
        throw insertError
      }

      orderId = newOrder.id
    }

    // Delete existing order items (if updating)
    if (existingOrder) {
      const { error: deleteError } = await supabase
        .from('order_items')
        .delete()
        .eq('order_id', orderId)
      
      if (deleteError) {
        // Error deleting old items
      }
    }

    // Insert order items (without images initially for faster processing)
    const orderItems = shopifyOrder.line_items.map((item) => {
      return {
        order_id: orderId,
        product_id: item.product_id.toString(),
        variant_id: item.variant_id.toString(),
        product_title: item.title,
        variant_title: item.variant_title,
        quantity: item.quantity,
        price: parseFloat(item.price),
        total: parseFloat(item.price) * item.quantity,
        sku: item.sku,
        image_url: null, // Will be fetched separately
        vendor: item.vendor,
        product_type: item.product_type,
        fulfillment_status: item.fulfillment_status,
        properties: item.properties || []
      }
    })

    console.log(`[Webhook] Inserting ${orderItems.length} order items for order ${orderId}`)
    console.log('[Webhook] Order items data:', JSON.stringify(orderItems, null, 2))

    const { data: insertedItems, error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)
      .select()

    if (itemsError) {
      console.error('[Webhook] Failed to insert order items:', itemsError)
      console.error('[Webhook] Order items that failed:', JSON.stringify(orderItems, null, 2))
      throw new Error(`Failed to insert order items: ${itemsError.message} (code: ${itemsError.code})`)
    }

    console.log(`[Webhook] Successfully inserted ${insertedItems?.length || 0} order items`)

    // Clear cart items for this user after successful order placement
    // Match product_ids from order items with cart items
    const productIdsInOrder = orderItems.map(item => item.product_id)
    
    if (productIdsInOrder.length > 0) {
      const { error: clearCartError } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .in('product_id', productIdsInOrder)
      
      if (clearCartError) {
        console.error('[Webhook] Failed to clear cart items:', clearCartError)
        // Don't throw - cart clearing is not critical for order success
      } else {
        console.log(`[Webhook] Successfully cleared ${productIdsInOrder.length} items from user cart`)
      }
    }

    // Immediately trigger image fetching directly in-process with a short timeout
    const timeoutPromise = new Promise(resolve => setTimeout(resolve, 2000))
    await Promise.race([updateOrderItemImages({ orderId }), timeoutPromise]).catch(() => {
      // Continue even if image fetch fails
    })

    return { success: true, orderId }
  } catch (error) {
    throw error
  }
}

/**
 * POST handler for Shopify order webhooks
 */
export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const body = await request.text()
    const hmacHeader = request.headers.get('x-shopify-hmac-sha256') || ''

    // Verify webhook signature
    if (!verifyShopifyWebhook(body, hmacHeader)) {
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 401 }
      )
    }

    // Parse order data
    let shopifyOrder: ShopifyOrder
    try {
      shopifyOrder = JSON.parse(body)
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON in webhook body' },
        { status: 400 }
      )
    }

    // Process the order
    const result = await processOrder(shopifyOrder)

    return NextResponse.json({
      success: true,
      message: 'Order processed successfully',
      orderId: result.orderId
    })

  } catch (error) {
    console.error('[Shopify Orders Webhook] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

/**
 * GET handler for testing
 */
export async function GET() {
  return NextResponse.json({
    status: 'OK',
    message: 'Shopify Order Webhook Endpoint is live',
    timestamp: new Date().toISOString(),
    config: {
      webhookSecretConfigured: !!SHOPIFY_WEBHOOK_SECRET,
      supabaseConfigured: !!supabaseServiceKey && !!supabaseUrl,
      ready: !!SHOPIFY_WEBHOOK_SECRET && !!supabaseServiceKey
    }
  })
}

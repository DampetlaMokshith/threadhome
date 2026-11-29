import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { verifyShopifyWebhook } from '@/lib/shopify'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import { updateOrderItemImages } from '@/lib/orders/update-order-images'

export interface ShopifyWebhookAddress {
  name?: string
  first_name?: string
  last_name?: string
  address1: string
  address2?: string | null
  city: string
  province?: string | null
  province_code?: string | null
  zip: string
  country: string
  phone?: string | null
  company?: string | null
}

export interface ShopifyWebhookLineItemProperty {
  name: string
  value: string
}

export interface ShopifyWebhookLineItem {
  id: number | string
  product_id?: number | string | null
  variant_id?: number | string | null
  title: string
  variant_title?: string | null
  quantity: number
  price: string
  sku?: string | null
  vendor?: string | null
  product_type?: string | null
  properties?: ShopifyWebhookLineItemProperty[]
  fulfillment_status?: string | null
  image?: {
    src?: string
  } | null
}

export interface ShopifyWebhookOrderPayload {
  id: number | string
  email?: string | null
  name?: string
  order_number?: number
  financial_status?: string | null
  fulfillment_status?: string | null
  total_price: string
  subtotal_price?: string
  total_tax?: string
  total_shipping_price_set?: {
    shop_money?: {
      amount?: string
    }
  }
  total_discounts?: string
  currency?: string
  customer?: {
    id?: number
    email?: string | null
    first_name?: string | null
    last_name?: string | null
    phone?: string | null
  } | null
  shipping_address?: ShopifyWebhookAddress | null
  billing_address?: ShopifyWebhookAddress | null
  line_items?: ShopifyWebhookLineItem[]
  note?: string | null
  tags?: string | null
  created_at?: string
  updated_at?: string
  processed_at?: string | null
  cancelled_at?: string | null
  cancel_reason?: string | null
}

function toAmount(value: string | number | null | undefined): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0
  }
  if (!value) return 0
  const parsed = parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function normalizeEmail(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase()
}

export function deriveOrderStatus(order: Pick<ShopifyWebhookOrderPayload, 'financial_status' | 'fulfillment_status' | 'cancelled_at'>): string {
  if (order.cancelled_at) return 'cancelled'
  if (order.financial_status === 'paid') return 'completed'
  return order.fulfillment_status || 'pending'
}

/**
 * Verify a Shopify webhook request's HMAC-SHA256 signature and parse its JSON body.
 */
export async function verifyWebhookRequest<T>(
  request: NextRequest
): Promise<{ ok: true; payload: T } | { ok: false; response: NextResponse }> {
  const body = await request.text()
  const hmacHeader = request.headers.get('x-shopify-hmac-sha256')

  if (!hmacHeader) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Missing HMAC header' },
        { status: 401 }
      ),
    }
  }

  if (!verifyShopifyWebhook(body, hmacHeader)) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Invalid HMAC signature' },
        { status: 401 }
      ),
    }
  }

  try {
    const payload = JSON.parse(body) as T
    return { ok: true, payload }
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Invalid JSON in webhook body' },
        { status: 400 }
      ),
    }
  }
}

/**
 * Look up a user in `public.users` by case-insensitive email in O(1) indexed query.
 */
export async function findPublicUserByEmail(
  email: string | null | undefined,
  supabaseClient?: SupabaseClient
): Promise<string | null> {
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedEmail) return null

  const supabase = supabaseClient ?? (await getServerSupabaseClient())
  const { data } = await supabase
    .from('users')
    .select('id')
    .ilike('email', normalizedEmail)
    .maybeSingle()

  return data?.id ?? null
}

/**
 * Find an existing `public.users` row by email or create one for guest checkouts,
 * without scanning `supabase.auth.admin.listUsers()`.
 */
export async function findOrCreatePublicUser(
  email: string | null | undefined,
  supabaseClient?: SupabaseClient
): Promise<string> {
  const normalizedEmail = normalizeEmail(email)
  if (!normalizedEmail) {
    throw new Error('Customer email is required to process order webhook')
  }

  const supabase = supabaseClient ?? (await getServerSupabaseClient())
  const existingId = await findPublicUserByEmail(normalizedEmail, supabase)
  if (existingId) {
    return existingId
  }

  const now = new Date().toISOString()
  const { data: newUser, error: createError } = await supabase
    .from('users')
    .insert({
      email: normalizedEmail,
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single()

  if (createError) {
    // Handle concurrent webhook delivery racing on the same email
    if (createError.code === '23505') {
      const racedId = await findPublicUserByEmail(normalizedEmail, supabase)
      if (racedId) return racedId
    }
    throw new Error(`Failed to create user: ${createError.message}`)
  }

  return newUser.id
}

/**
 * Process a Shopify order webhook payload consistently into Supabase `orders`, `order_items`,
 * and user `cart_items` cleanup (shipping/billing addresses are stored as JSONB on `orders`).
 */
export async function processShopifyOrderWebhook(
  shopifyOrder: ShopifyWebhookOrderPayload,
  options: { clearFullCart?: boolean } = {}
): Promise<{ success: true; orderId: string; orderNumber: string; userId: string }> {
  const supabase = await getServerSupabaseClient()
  const customerEmail = normalizeEmail(shopifyOrder.email || shopifyOrder.customer?.email)
  const customerName =
    `${shopifyOrder.customer?.first_name || ''} ${shopifyOrder.customer?.last_name || ''}`.trim() ||
    shopifyOrder.shipping_address?.name ||
    `${shopifyOrder.shipping_address?.first_name || ''} ${shopifyOrder.shipping_address?.last_name || ''}`.trim() ||
    'Guest'

  const userId = await findOrCreatePublicUser(customerEmail, supabase)
  const shopifyOrderId = shopifyOrder.id.toString()
  const now = new Date().toISOString()
  const orderNumber = shopifyOrder.name || `#${shopifyOrder.order_number ?? shopifyOrder.id}`

  const { data: existingOrder, error: checkError } = await supabase
    .from('orders')
    .select('id')
    .eq('shopify_order_id', shopifyOrderId)
    .maybeSingle()

  if (checkError) {
    throw new Error(`Failed to check existing order: ${checkError.message}`)
  }

  const orderData = {
    user_id: userId,
    shopify_order_id: shopifyOrderId,
    order_number: orderNumber,
    customer_email: customerEmail,
    customer_name: customerName,
    customer_phone: shopifyOrder.customer?.phone || shopifyOrder.shipping_address?.phone || null,
    total_amount: toAmount(shopifyOrder.total_price),
    subtotal_amount: toAmount(shopifyOrder.subtotal_price ?? shopifyOrder.total_price),
    tax_amount: toAmount(shopifyOrder.total_tax),
    shipping_amount: toAmount(shopifyOrder.total_shipping_price_set?.shop_money?.amount),
    discount_amount: toAmount(shopifyOrder.total_discounts),
    currency: shopifyOrder.currency || 'INR',
    financial_status: shopifyOrder.financial_status || 'pending',
    fulfillment_status: shopifyOrder.fulfillment_status || 'unfulfilled',
    status: deriveOrderStatus(shopifyOrder),
    payment_status: shopifyOrder.financial_status || 'pending',
    shipping_address: shopifyOrder.shipping_address ?? null,
    billing_address: shopifyOrder.billing_address ?? null,
    line_items: shopifyOrder.line_items ?? [],
    note: shopifyOrder.note ?? null,
    tags: shopifyOrder.tags ?? null,
    order_date: shopifyOrder.created_at || now,
    processed_at: shopifyOrder.processed_at ?? null,
    cancelled_at: shopifyOrder.cancelled_at ?? null,
    cancel_reason: shopifyOrder.cancel_reason ?? null,
    shopify_created_at: shopifyOrder.created_at || now,
    shopify_updated_at: shopifyOrder.updated_at || now,
    updated_at: now,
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

    const { error: deleteError } = await supabase
      .from('order_items')
      .delete()
      .eq('order_id', orderId)

    if (deleteError) {
      throw new Error(`Failed to replace order items: ${deleteError.message}`)
    }
  } else {
    const { data: newOrder, error: insertError } = await supabase
      .from('orders')
      .insert(orderData)
      .select('id')
      .single()

    if (insertError || !newOrder) {
      throw insertError || new Error('Failed to insert order')
    }

    orderId = newOrder.id
  }

  const lineItems = shopifyOrder.line_items ?? []
  const orderItems = lineItems.map((item) => {
    const unitPrice = toAmount(item.price)
    return {
      order_id: orderId,
      product_id: (item.product_id ?? '').toString(),
      variant_id: (item.variant_id ?? '').toString(),
      product_title: item.title,
      variant_title: item.variant_title ?? null,
      quantity: item.quantity,
      price: unitPrice,
      total: unitPrice * item.quantity,
      sku: item.sku ?? null,
      image_url: item.image?.src ?? null,
      vendor: item.vendor ?? null,
      product_type: item.product_type ?? null,
      fulfillment_status: item.fulfillment_status ?? null,
      properties: item.properties ?? [],
    }
  })

  if (orderItems.length > 0) {
    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems)

    if (itemsError) {
      throw new Error(`Failed to insert order items: ${itemsError.message} (code: ${itemsError.code})`)
    }
  }

  // Clear ordered items (or full cart on paid events)
  if (options.clearFullCart) {
    await supabase.from('cart_items').delete().eq('user_id', userId)
  } else {
    const productIdsInOrder = orderItems
      .map((item) => item.product_id)
      .filter((id) => id.length > 0)

    if (productIdsInOrder.length > 0) {
      await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', userId)
        .in('product_id', productIdsInOrder)
    }
  }

  const needsImageBackfill = orderItems.some((item) => !item.image_url && item.product_id)
  if (needsImageBackfill) {
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 2000))
    await Promise.race([updateOrderItemImages({ orderId }), timeoutPromise]).catch(() => {
      // Non-critical if Shopify Admin API lookup times out
    })
  }

  return { success: true, orderId, orderNumber, userId }
}

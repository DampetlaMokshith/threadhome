import { getServerSupabaseClient } from '@/lib/supabase/server'

/** Fetch featured image URL for a Shopify product via the Admin API. */
async function fetchShopifyProductImage(productId: string): Promise<string | null> {
  const domain = process.env.SHOPIFY_STORE_DOMAIN?.replace(/^https?:\/\//, '')
  const accessToken = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN

  if (!domain || !accessToken) {
    return null
  }

  try {
    const response = await fetch(
      `https://${domain}/admin/api/2024-10/products/${encodeURIComponent(productId)}.json`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    const product = data.product

    if (product?.image?.src) {
      return product.image.src
    }

    if (Array.isArray(product?.images) && product.images.length > 0) {
      return product.images[0].src ?? null
    }

    return null
  } catch {
    return null
  }
}

export interface UpdateOrderImagesOptions {
  orderId?: string
  allowedOrderIds?: string[]
}

/**
 * Backfill missing `image_url` fields on `order_items` from Shopify Admin API.
 * Pass `allowedOrderIds` when triggered from a user-scoped API route.
 */
export async function updateOrderItemImages({
  orderId,
  allowedOrderIds,
}: UpdateOrderImagesOptions = {}) {
  const supabase = await getServerSupabaseClient()

  let query = supabase
    .from('order_items')
    .select('id, order_id, product_id, image_url')
    .is('image_url', null)

  if (orderId) {
    query = query.eq('order_id', orderId)
  } else if (allowedOrderIds) {
    if (allowedOrderIds.length === 0) {
      return { updated: 0, total: 0 }
    }
    query = query.in('order_id', allowedOrderIds)
  }

  const { data: orderItems, error: fetchError } = await query

  if (fetchError) {
    throw fetchError
  }

  if (!orderItems || orderItems.length === 0) {
    return { updated: 0, total: 0 }
  }

  // Deduplicate Shopify product image requests when multiple order items share a product
  const uniqueProductIds = [...new Set(orderItems.map((i) => i.product_id).filter(Boolean))]
  const imageByProductId = new Map<string, string | null>()

  await Promise.all(
    uniqueProductIds.map(async (pid) => {
      imageByProductId.set(pid, await fetchShopifyProductImage(pid))
    })
  )

  let updatedCount = 0
  await Promise.all(
    orderItems.map(async (item) => {
      const imageUrl = item.product_id ? imageByProductId.get(item.product_id) : null
      if (!imageUrl) return

      const { error: updateError } = await supabase
        .from('order_items')
        .update({ image_url: imageUrl })
        .eq('id', item.id)

      if (!updateError) {
        updatedCount++
      }
    })
  )

  return { updated: updatedCount, total: orderItems.length }
}

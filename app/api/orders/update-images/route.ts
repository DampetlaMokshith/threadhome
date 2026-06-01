import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client with service role for server-side operations
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

// Shopify credentials
const SHOPIFY_STORE_DOMAIN = process.env.SHOPIFY_STORE_DOMAIN!
const SHOPIFY_ADMIN_ACCESS_TOKEN = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN!

/**
 * Fetch product image from Shopify Admin API
 */
async function fetchProductImage(productId: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://${SHOPIFY_STORE_DOMAIN}/admin/api/2024-10/products/${productId}.json`,
      {
        headers: {
          'X-Shopify-Access-Token': SHOPIFY_ADMIN_ACCESS_TOKEN,
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    const product = data.product

    // Try to get the featured image
    if (product?.image?.src) {
      return product.image.src
    }

    // Fallback to first image if available
    if (product?.images && product.images.length > 0) {
      return product.images[0].src
    }

    return null
  } catch {
    return null
  }
}

/**
 * POST handler to update images for order items
 * Can be called with specific order_id or without to update all items without images
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { orderId } = body

    // Build query to get order items without images
    let query = supabase
      .from('order_items')
      .select('id, product_id, variant_id, image_url')
      .is('image_url', null)

    // If orderId provided, only update that order's items
    if (orderId) {
      query = query.eq('order_id', orderId)
    }

    const { data: orderItems, error: fetchError } = await query

    if (fetchError) {
      throw fetchError
    }

    if (!orderItems || orderItems.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No items to update',
        updated: 0
      })
    }

    // Fetch images for each item and update
    let updatedCount = 0
    const updatePromises = orderItems.map(async (item) => {
      if (!item.product_id) return

      // Fetch image from Shopify
      const imageUrl = await fetchProductImage(item.product_id)

      if (imageUrl) {
        // Update the order item with image URL
        const { error: updateError } = await supabase
          .from('order_items')
          .update({ image_url: imageUrl })
          .eq('id', item.id)

        if (!updateError) {
          updatedCount++
        }
      }
    })

    await Promise.all(updatePromises)

    return NextResponse.json({
      success: true,
      message: `Updated ${updatedCount} order items with images`,
      updated: updatedCount,
      total: orderItems.length
    })

  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * GET handler to check status of images
 */
export async function GET() {
  try {
    // Count total order items
    const { count: totalCount } = await supabase
      .from('order_items')
      .select('*', { count: 'exact', head: true })

    // Count items without images
    const { count: withoutImagesCount } = await supabase
      .from('order_items')
      .select('*', { count: 'exact', head: true })
      .is('image_url', null)

    // Count items with images
    const { count: withImagesCount } = await supabase
      .from('order_items')
      .select('*', { count: 'exact', head: true })
      .not('image_url', 'is', null)

    return NextResponse.json({
      success: true,
      stats: {
        total: totalCount || 0,
        withImages: withImagesCount || 0,
        withoutImages: withoutImagesCount || 0,
        percentage: totalCount ? Math.round(((withImagesCount || 0) / totalCount) * 100) : 0
      }
    })

  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

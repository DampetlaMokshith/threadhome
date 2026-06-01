import { NextRequest, NextResponse } from 'next/server'
import { client } from '@/sanity/lib/client'
import crypto from 'crypto'

const SHOPIFY_WEBHOOK_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET!

/**
 * Verify Shopify webhook signature
 */
function verifyShopifyWebhook(body: string, hmacHeader: string): boolean {
  if (!SHOPIFY_WEBHOOK_SECRET) {
    console.error('SHOPIFY_WEBHOOK_SECRET is not set')
    return false
  }

  const hash = crypto
    .createHmac('sha256', SHOPIFY_WEBHOOK_SECRET)
    .update(body, 'utf8')
    .digest('base64')

  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(hmacHeader))
}

/**
 * Transform Shopify product to Sanity format
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function transformShopifyProduct(shopifyProduct: any) {
  return {
    _type: 'shopifyProduct',
    _id: `shopify-${shopifyProduct.id}`,
    shopifyId: shopifyProduct.id.toString(),
    title: shopifyProduct.title,
    handle: shopifyProduct.handle,
    descriptionHtml: shopifyProduct.body_html || shopifyProduct.description,
    status: shopifyProduct.status,
    vendor: shopifyProduct.vendor,
    productType: shopifyProduct.product_type,
    tags: shopifyProduct.tags ? shopifyProduct.tags.split(', ') : [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    images: shopifyProduct.images?.map((img: any) => ({
      _key: img.id.toString(),
      id: img.id.toString(),
      src: img.src,
      altText: img.alt || '',
      width: img.width,
      height: img.height,
    })) || [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    variants: shopifyProduct.variants?.map((variant: any) => ({
      _key: variant.id.toString(),
      id: variant.id.toString(),
      title: variant.title,
      sku: variant.sku || '',
      price: parseFloat(variant.price),
      compareAtPrice: variant.compare_at_price ? parseFloat(variant.compare_at_price) : null,
      inventoryQuantity: variant.inventory_quantity || 0,
    })) || [],
    priceRange: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      minVariantPrice: Math.min(...(shopifyProduct.variants?.map((v: any) => parseFloat(v.price)) || [0])),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      maxVariantPrice: Math.max(...(shopifyProduct.variants?.map((v: any) => parseFloat(v.price)) || [0])),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    availableForSale: shopifyProduct.variants?.some((v: any) => v.inventory_quantity > 0) || false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    totalInventory: shopifyProduct.variants?.reduce((sum: number, v: any) => sum + (v.inventory_quantity || 0), 0) || 0,
    createdAt: shopifyProduct.created_at,
    updatedAt: shopifyProduct.updated_at,
    lastSyncedAt: new Date().toISOString(),
  }
}

/**
 * Webhook handler for Shopify product creation and updates
 */
export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const body = await request.text()
    const hmacHeader = request.headers.get('x-shopify-hmac-sha256')

    if (!hmacHeader) {
      console.error('Missing HMAC header')
      return NextResponse.json({ error: 'Missing HMAC header' }, { status: 401 })
    }

    // Verify webhook signature
    if (!verifyShopifyWebhook(body, hmacHeader)) {
      console.error('Invalid webhook signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    const shopifyProduct = JSON.parse(body)
    const topic = request.headers.get('x-shopify-topic')

    console.log(`[Shopify Webhook] ${topic} - Product ID: ${shopifyProduct.id}`)

    // Transform and sync to Sanity
    const sanityProduct = transformShopifyProduct(shopifyProduct)

    // Create or update in Sanity
    await client.createOrReplace(sanityProduct)

    console.log(`[Sanity] Synced product: ${sanityProduct.title}`)

    return NextResponse.json({
      success: true,
      message: 'Product synced to Sanity',
      productId: sanityProduct._id,
    })
  } catch (error) {
    console.error('[Shopify Webhook Error]:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// Support GET for webhook verification during setup
export async function GET() {
  return NextResponse.json({
    message: 'Shopify product sync webhook endpoint',
    status: 'active',
  })
}

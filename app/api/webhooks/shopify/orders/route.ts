import { NextRequest, NextResponse } from 'next/server'
import {
  processShopifyOrderWebhook,
  verifyWebhookRequest,
  type ShopifyWebhookOrderPayload,
} from '@/lib/shopify/order-webhook'

/**
 * POST handler for Shopify order webhooks
 */
export async function POST(request: NextRequest) {
  try {
    const verified = await verifyWebhookRequest<ShopifyWebhookOrderPayload>(request)
    if (!verified.ok) {
      return verified.response
    }

    const result = await processShopifyOrderWebhook(verified.payload)

    return NextResponse.json({
      success: true,
      message: 'Order processed successfully',
      orderId: result.orderId,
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
    timestamp: new Date().toISOString(),
  })
}

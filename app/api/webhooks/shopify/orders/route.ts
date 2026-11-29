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
  const webhookSecretConfigured = !!process.env.SHOPIFY_WEBHOOK_SECRET
  const supabaseConfigured =
    !!process.env.SUPABASE_SERVICE_ROLE_KEY && !!process.env.NEXT_PUBLIC_SUPABASE_URL

  return NextResponse.json({
    status: 'OK',
    message: 'Shopify Order Webhook Endpoint is live',
    timestamp: new Date().toISOString(),
    config: {
      webhookSecretConfigured,
      supabaseConfigured,
      ready: webhookSecretConfigured && supabaseConfigured,
    },
  })
}

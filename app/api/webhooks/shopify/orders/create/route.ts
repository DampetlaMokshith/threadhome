import { NextRequest, NextResponse } from 'next/server'
import {
  processShopifyOrderWebhook,
  verifyWebhookRequest,
  type ShopifyWebhookOrderPayload,
} from '@/lib/shopify/order-webhook'

export async function POST(request: NextRequest) {
  try {
    const verified = await verifyWebhookRequest<ShopifyWebhookOrderPayload>(request)
    if (!verified.ok) {
      return verified.response
    }

    const result = await processShopifyOrderWebhook(verified.payload)

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: { orderId: result.orderId },
    })
  } catch (error) {
    console.error('[Shopify Orders/Create Webhook] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

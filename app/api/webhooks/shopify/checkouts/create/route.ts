import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import {
  findPublicUserByEmail,
  verifyWebhookRequest,
} from '@/lib/shopify/order-webhook'
import type { ShopifyCheckoutCreateWebhook } from '@/types/shopify'

export async function POST(request: NextRequest) {
  try {
    const verified = await verifyWebhookRequest<ShopifyCheckoutCreateWebhook>(request)
    if (!verified.ok) {
      return verified.response
    }

    const checkoutData = verified.payload

    if (checkoutData.email) {
      const supabase = await getServerSupabaseClient()
      const userId = await findPublicUserByEmail(checkoutData.email, supabase)
      if (userId) {
        console.log('[Shopify Checkout/Create] Matched user:', userId)
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Checkout tracked successfully',
      data: { checkoutToken: checkoutData.token },
    })
  } catch (error) {
    console.error('[Shopify Checkout/Create Webhook] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

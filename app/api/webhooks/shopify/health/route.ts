import { NextRequest, NextResponse } from 'next/server'

/**
 * Webhook Health Check Endpoint
 * 
 * Use this to verify your webhook endpoint is accessible
 * Test URL: https://[ngrok-url]/api/webhooks/shopify/health
 */
export async function GET(_request: NextRequest) {
  return NextResponse.json({
    status: 'healthy',
    message: 'Shopify webhook endpoint is accessible',
    timestamp: new Date().toISOString(),
    environment: {
      hasWebhookSecret: !!process.env.SHOPIFY_WEBHOOK_SECRET,
      hasSupabaseUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      hasSupabaseKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
  })
}

export async function POST(_request: NextRequest) {
  return NextResponse.json({
    status: 'ok',
    message: 'Webhook endpoint is working. Use /orders/paid for payment webhooks.',
  })
}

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
    timestamp: new Date().toISOString(),
  })
}

export async function POST(_request: NextRequest) {
  return NextResponse.json({
    status: 'ok',
    message: 'Webhook endpoint is working. Use /orders/paid for payment webhooks.',
  })
}

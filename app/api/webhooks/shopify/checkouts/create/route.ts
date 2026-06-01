import { NextRequest, NextResponse } from 'next/server'
import { verifyShopifyWebhook } from '@/lib/shopify'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import type { ShopifyCheckoutCreateWebhook } from '@/types/shopify'

export async function POST(request: NextRequest) {
  try {
    // Get raw body for HMAC verification
    const body = await request.text()
    const hmacHeader = request.headers.get('x-shopify-hmac-sha256')

    if (!hmacHeader) {
      return NextResponse.json(
        { success: false, error: 'Missing HMAC header' },
        { status: 401 }
      )
    }

    // Verify webhook authenticity
    const isValid = verifyShopifyWebhook(body, hmacHeader)

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid HMAC signature' },
        { status: 401 }
      )
    }

    // Parse the checkout data
    const checkoutData: ShopifyCheckoutCreateWebhook = JSON.parse(body)

    console.log('Checkout created:', checkoutData.token)

    // Get server Supabase client (with service role)
    const supabase = await getServerSupabaseClient()

    // If customer exists and is logged in, we can save cart items to their account
    if (checkoutData.customer && checkoutData.email) {
      // Find user by email
      const { data: existingUser } = await supabase
        .from('users')
        .select('id')
        .eq('email', checkoutData.email)
        .single()

      if (existingUser) {
        // Optionally: Clear their cart since they're checking out
        // Or save checkout data for analytics
        console.log('User found for checkout:', existingUser.id)
        
        // You can save checkout analytics here
        // For now, we just log it
      }
    }

    // Log checkout creation for analytics
    console.log('Checkout details:', {
      token: checkoutData.token,
      email: checkoutData.email,
      itemCount: checkoutData.line_items.length,
      totalPrice: checkoutData.total_price,
    })

    return NextResponse.json({
      success: true,
      message: 'Checkout tracked successfully',
      data: { checkoutToken: checkoutData.token },
    })
  } catch (error) {
    console.error('Checkout webhook error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

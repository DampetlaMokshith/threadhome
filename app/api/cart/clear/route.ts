import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'

/**
 * Clear user's cart after successful Shopify checkout
 * Called from the client after being redirected back from Shopify
 */
export async function POST(request: NextRequest) {
  if (!(await checkDistributedRateLimit('cart-clear', getClientIp(request), 15, 60_000))) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Delete all cart items for this user
    const { error: deleteError } = await supabase
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)

    if (deleteError) {
      console.error('Error clearing cart:', deleteError)
      return NextResponse.json(
        { error: 'Failed to clear cart', details: deleteError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Cart cleared successfully'
    })

  } catch (error) {
    console.error('Cart clear error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

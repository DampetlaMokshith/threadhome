import { NextRequest, NextResponse } from 'next/server'
import { createClient, getServerSupabaseClient } from '@/lib/supabase/server'
import { updateOrderItemImages } from '@/lib/orders/update-order-images'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

async function getAuthenticatedUserOrderIds(userId: string): Promise<string[]> {
  const supabaseAdmin = await getServerSupabaseClient()
  const { data: orders, error } = await supabaseAdmin
    .from('orders')
    .select('id')
    .eq('user_id', userId)

  if (error) {
    throw error
  }

  return (orders ?? []).map((o) => o.id)
}

/**
 * POST handler to update missing images for the authenticated user's order items.
 */
export async function POST(request: NextRequest) {
  if (!checkRateLimit('orders-update-images', getClientIp(request), 12)) {
    return NextResponse.json({ success: false, error: 'Too many requests' }, { status: 429 })
  }

  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => ({}))
    const orderId = typeof body?.orderId === 'string' ? body.orderId : undefined

    const userOrderIds = await getAuthenticatedUserOrderIds(user.id)

    if (orderId && !userOrderIds.includes(orderId)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { updated, total } = await updateOrderItemImages({
      orderId,
      allowedOrderIds: userOrderIds,
    })

    if (total === 0) {
      return NextResponse.json({
        success: true,
        message: 'No items to update',
        updated: 0,
      })
    }

    return NextResponse.json({
      success: true,
      message: `Updated ${updated} order items with images`,
      updated,
      total,
    })
  } catch (error) {
    console.error('[/api/orders/update-images] Error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update order images' },
      { status: 500 }
    )
  }
}

/**
 * GET handler to check image status for the authenticated user's order items.
 */
export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const userOrderIds = await getAuthenticatedUserOrderIds(user.id)
    if (userOrderIds.length === 0) {
      return NextResponse.json({
        success: true,
        stats: { total: 0, withImages: 0, withoutImages: 0, percentage: 0 },
      })
    }

    const supabaseAdmin = await getServerSupabaseClient()

    const [{ count: totalCount }, { count: withoutImagesCount }, { count: withImagesCount }] =
      await Promise.all([
        supabaseAdmin
          .from('order_items')
          .select('*', { count: 'exact', head: true })
          .in('order_id', userOrderIds),
        supabaseAdmin
          .from('order_items')
          .select('*', { count: 'exact', head: true })
          .in('order_id', userOrderIds)
          .is('image_url', null),
        supabaseAdmin
          .from('order_items')
          .select('*', { count: 'exact', head: true })
          .in('order_id', userOrderIds)
          .not('image_url', 'is', null),
      ])

    const total = totalCount || 0
    const withImages = withImagesCount || 0

    return NextResponse.json({
      success: true,
      stats: {
        total,
        withImages,
        withoutImages: withoutImagesCount || 0,
        percentage: total ? Math.round((withImages / total) * 100) : 0,
      },
    })
  } catch (error) {
    console.error('[/api/orders/update-images] GET error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to load order image stats' },
      { status: 500 }
    )
  }
}

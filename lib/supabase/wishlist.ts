import { createClient } from '@/lib/supabase/client'

export interface WishlistItem {
  id?: string
  user_id?: string
  product_id: string
  product_handle: string
  title: string
  price: number
  image: string
  created_at?: string
}

async function getOptionalSessionUserId(): Promise<string | null> {
  const supabase = createClient()
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error || !session?.user?.id) return null
  return session.user.id
}

async function requireSessionUserId(): Promise<string> {
  const supabase = createClient()
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error) {
    throw new Error(`Authentication error: ${error.message}`)
  }
  if (!session?.user?.id) {
    throw new Error('You must be logged in')
  }
  return session.user.id
}

/**
 * Add item to wishlist in Supabase
 */
export async function addToWishlist(item: Omit<WishlistItem, 'id' | 'user_id' | 'created_at'>) {
  const supabase = createClient()
  const userId = await requireSessionUserId()

  // Check if item already exists
  const { data: existingItem, error: checkError } = await supabase
    .from('wishlist_items')
    .select('*')
    .eq('user_id', userId)
    .eq('product_id', item.product_id)
    .maybeSingle()

  if (checkError) {
    throw new Error(`Database error: ${checkError.message}`)
  }

  if (existingItem) {
    return existingItem
  }

  const { data, error } = await supabase
    .from('wishlist_items')
    .insert({
      user_id: userId,
      product_id: item.product_id,
      product_handle: item.product_handle,
      title: item.title,
      price: item.price,
      image: item.image
    })
    .select()
    .single()

  if (error) {
    // Handle concurrent double-click race on unique constraint (23505)
    if (error.code === '23505') {
      const { data: raced } = await supabase
        .from('wishlist_items')
        .select('*')
        .eq('user_id', userId)
        .eq('product_id', item.product_id)
        .maybeSingle()
      if (raced) return raced
    }
    throw new Error(`Failed to add to wishlist: ${error.message}`)
  }

  return data
}

/**
 * Get all wishlist items for current user
 */
export async function getWishlistItems(): Promise<WishlistItem[]> {
  const userId = await getOptionalSessionUserId()
  if (!userId) return []

  const supabase = createClient()
  const { data, error } = await supabase
    .from('wishlist_items')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Remove item from wishlist
 */
export async function removeFromWishlist(productId: string) {
  const userId = await requireSessionUserId()
  const supabase = createClient()

  const { error } = await supabase
    .from('wishlist_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId)

  if (error) throw error
}

/**
 * Check if product is in wishlist
 */
export async function isInWishlist(productId: string): Promise<boolean> {
  const userId = await getOptionalSessionUserId()
  if (!userId) return false

  const supabase = createClient()
  const { data, error } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .maybeSingle()

  if (error) {
    return false
  }

  return !!data
}

/**
 * Get wishlist count
 */
export async function getWishlistCount(): Promise<number> {
  const userId = await getOptionalSessionUserId()
  if (!userId) return 0

  const supabase = createClient()
  const { count, error } = await supabase
    .from('wishlist_items')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)

  if (error) return 0
  return count || 0
}

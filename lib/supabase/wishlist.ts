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

/**
 * Add item to wishlist in Supabase
 */
export async function addToWishlist(item: Omit<WishlistItem, 'id' | 'user_id' | 'created_at'>) {
  const supabase = createClient()
  
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError) {
    throw new Error(`Authentication error: ${userError.message}`)
  }
  
  if (!user) {
    throw new Error('You must be logged in to add items to wishlist')
  }

  // Check if item already exists
  const { data: existingItem, error: checkError } = await supabase
    .from('wishlist_items')
    .select('*')
    .eq('user_id', user.id)
    .eq('product_id', item.product_id)
    .single()

  if (checkError && checkError.code !== 'PGRST116') {
    throw new Error(`Database error: ${checkError.message}`)
  }

  if (existingItem) {
    // Item already in wishlist
    return existingItem
  }
  // Insert new item
  const { data, error } = await supabase
    .from('wishlist_items')
    .insert({
      user_id: user.id,
      product_id: item.product_id,
      product_handle: item.product_handle,
      title: item.title,
      price: item.price,
      image: item.image
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to add to wishlist: ${error.message}`)
  }
  
  return data
}

/**
 * Get all wishlist items for current user
 */
export async function getWishlistItems(): Promise<WishlistItem[]> {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    return []
  }

  const { data, error } = await supabase
    .from('wishlist_items')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Remove item from wishlist
 */
export async function removeFromWishlist(productId: string) {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('You must be logged in')
  }

  const { error } = await supabase
    .from('wishlist_items')
    .delete()
    .eq('user_id', user.id)
    .eq('product_id', productId)

  if (error) throw error
}

/**
 * Check if product is in wishlist
 */
export async function isInWishlist(productId: string): Promise<boolean> {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    return false
  }

  const { data, error } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('user_id', user.id)
    .eq('product_id', productId)
    .single()

  if (error && error.code !== 'PGRST116') {
    return false
  }

  return !!data
}

/**
 * Get wishlist count
 */
export async function getWishlistCount(): Promise<number> {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    return 0
  }

  const { count, error } = await supabase
    .from('wishlist_items')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  if (error) return 0
  return count || 0
}

import { createClient } from '@/lib/supabase/client'

export interface CartItem {
  id?: string
  user_id?: string
  product_id: string
  variant_id: string
  title: string
  price: number
  compare_at_price: number | null
  quantity: number
  image: string
  brand?: string
  created_at?: string
  updated_at?: string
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

async function getOptionalSessionUserId(): Promise<string | null> {
  const supabase = createClient()
  const { data: { session }, error } = await supabase.auth.getSession()
  if (error || !session?.user?.id) return null
  return session.user.id
}

/**
 * Add item to cart in Supabase
 */
export async function addToCart(item: Omit<CartItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>) {
  const supabase = createClient()
  const userId = await requireSessionUserId()

  const normalizedQuantity = Math.max(1, Math.min(99, Math.floor(item.quantity || 1)))

  const findExisting = async () => {
    let checkQuery = supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', userId)
      .eq('product_id', item.product_id)

    if (item.variant_id) {
      checkQuery = checkQuery.eq('variant_id', item.variant_id)
    }

    return checkQuery.maybeSingle()
  }

  const { data: existingItem, error: checkError } = await findExisting()

  if (checkError) {
    throw new Error(`Database error: ${checkError.message}`)
  }

  if (existingItem) {
    const { data, error } = await supabase
      .from('cart_items')
      .update({
        quantity: Math.min(99, existingItem.quantity + normalizedQuantity),
        updated_at: new Date().toISOString()
      })
      .eq('id', existingItem.id)
      .eq('user_id', userId)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update cart: ${error.message}`)
    }
    return data
  } else {
    const { data, error } = await supabase
      .from('cart_items')
      .insert({
        user_id: userId,
        product_id: item.product_id,
        variant_id: item.variant_id,
        title: item.title,
        price: item.price,
        compare_at_price: item.compare_at_price,
        quantity: normalizedQuantity,
        image: item.image,
        brand: item.brand
      })
      .select()
      .single()

    if (error) {
      // Handle concurrent double-click race on unique constraint (23505)
      if (error.code === '23505') {
        const { data: racedItem } = await findExisting()
        if (racedItem) {
          const { data: updated, error: updateErr } = await supabase
            .from('cart_items')
            .update({
              quantity: Math.min(99, racedItem.quantity + normalizedQuantity),
              updated_at: new Date().toISOString()
            })
            .eq('id', racedItem.id)
            .eq('user_id', userId)
            .select()
            .single()
          if (!updateErr && updated) return updated
        }
      }
      throw new Error(`Failed to add to cart: ${error.message}`)
    }
    return data
  }
}

/**
 * Get all cart items for current user
 */
export async function getCartItems(): Promise<CartItem[]> {
  const userId = await getOptionalSessionUserId()
  if (!userId) return []

  const supabase = createClient()
  const { data, error } = await supabase
    .from('cart_items')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Update cart item quantity
 */
export async function updateCartItemQuantity(
  productId: string,
  quantity: number,
  variantId?: string
) {
  const userId = await requireSessionUserId()
  const supabase = createClient()
  const normalizedQuantity = Math.max(1, Math.min(99, Math.floor(quantity || 1)))

  let updateQuery = supabase
    .from('cart_items')
    .update({
      quantity: normalizedQuantity,
      updated_at: new Date().toISOString()
    })
    .eq('user_id', userId)
    .eq('product_id', productId)

  if (variantId) {
    updateQuery = updateQuery.eq('variant_id', variantId)
  }

  const { data, error } = await updateQuery.select()

  if (error) throw error
  return data?.[0]
}

/**
 * Remove item from cart
 */
export async function removeFromCart(productId: string, variantId?: string) {
  const userId = await requireSessionUserId()
  const supabase = createClient()

  let deleteQuery = supabase
    .from('cart_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId)

  if (variantId) {
    deleteQuery = deleteQuery.eq('variant_id', variantId)
  }

  const { error } = await deleteQuery

  if (error) throw error
}

/**
 * Clear all cart items
 */
export async function clearCart() {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('You must be logged in')
  }

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('user_id', user.id)

  if (error) throw error
}

/**
 * Get cart count (total quantity of all items)
 */
export async function getCartCount(): Promise<number> {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    return 0
  }

  const { data, error } = await supabase
    .from('cart_items')
    .select('quantity')
    .eq('user_id', user.id)

  if (error || !data) return 0
  
  // Sum all quantities
  return data.reduce((total, item) => total + (item.quantity || 0), 0)
}

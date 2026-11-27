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

/**
 * Add item to cart in Supabase
 */
export async function addToCart(item: Omit<CartItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>) {
  const supabase = createClient()
  
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError) {
    throw new Error(`Authentication error: ${userError.message}`)
  }
  
  if (!user) {
    throw new Error('You must be logged in to add items to cart')
  }

  const normalizedQuantity = Math.max(1, Math.min(99, Math.floor(item.quantity || 1)))

  // Match duplicate item by (user_id, product_id, variant_id) when variant_id is present
  let checkQuery = supabase
    .from('cart_items')
    .select('*')
    .eq('user_id', user.id)
    .eq('product_id', item.product_id)

  if (item.variant_id) {
    checkQuery = checkQuery.eq('variant_id', item.variant_id)
  }

  const { data: existingItem, error: checkError } = await checkQuery.maybeSingle()

  if (checkError) {
    throw new Error(`Database error: ${checkError.message}`)
  }

  if (existingItem) {
    // Update quantity if matching variant exists
    const { data, error } = await supabase
      .from('cart_items')
      .update({
        quantity: Math.min(99, existingItem.quantity + normalizedQuantity),
        updated_at: new Date().toISOString()
      })
      .eq('id', existingItem.id)
      .select()
      .single()

    if (error) {
      throw new Error(`Failed to update cart: ${error.message}`)
    }
    return data
  } else {
    // Insert new item
    const { data, error } = await supabase
      .from('cart_items')
      .insert({
        user_id: user.id,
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
      throw new Error(`Failed to add to cart: ${error.message}`)
    }
    return data
  }
}

/**
 * Get all cart items for current user
 */
export async function getCartItems(): Promise<CartItem[]> {
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    return []
  }

  const { data, error } = await supabase
    .from('cart_items')
    .select('*')
    .eq('user_id', user.id)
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
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('You must be logged in')
  }

  const normalizedQuantity = Math.max(1, Math.min(99, Math.floor(quantity || 1)))

  let updateQuery = supabase
    .from('cart_items')
    .update({
      quantity: normalizedQuantity,
      updated_at: new Date().toISOString()
    })
    .eq('user_id', user.id)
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
  const supabase = createClient()
  
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  
  if (userError || !user) {
    throw new Error('You must be logged in')
  }

  let deleteQuery = supabase
    .from('cart_items')
    .delete()
    .eq('user_id', user.id)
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

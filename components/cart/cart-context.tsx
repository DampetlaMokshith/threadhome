'use client'

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createClient } from '@/lib/supabase/client'
import { useWishlist } from '@/components/wishlist/wishlist-context'

export interface CartItemSummary {
  product_id: string
  variant_id: string
  quantity: number
}

interface CartContextValue {
  cartCount: number
  cartLoaded: boolean
  cartItems: CartItemSummary[]
  getCartItemQuantity: (productId: string, variantId?: string) => number
  markCartItemAdded: (productId: string, variantId: string, quantity?: number) => void
  refreshCartCount: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, authLoaded } = useWishlist()
  const [cartCount, setCartCount] = useState(0)
  const [cartItems, setCartItems] = useState<CartItemSummary[]>([])
  const [cartLoaded, setCartLoaded] = useState(false)
  const lastFetchedUserIdRef = useRef<string | null | undefined>(undefined)

  const fetchCountForUser = useCallback(async (userId: string | null) => {
    if (!userId) {
      setCartCount(0)
      setCartItems([])
      setCartLoaded(true)
      return
    }

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('cart_items')
        .select('product_id, variant_id, quantity')
        .eq('user_id', userId)

      if (error) throw error
      const items: CartItemSummary[] = (data || []).map(
        (row: { product_id?: string | null; variant_id?: string | null; quantity?: number | null }) => ({
          product_id: row.product_id || '',
          variant_id: row.variant_id || '',
          quantity: row.quantity || 0,
        })
      )
      const total = items.reduce((sum, item) => sum + item.quantity, 0)
      setCartItems(items)
      setCartCount(total)
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading shared cart count:', err)
      }
    } finally {
      setCartLoaded(true)
    }
  }, [])

  const refreshCartCount = useCallback(async () => {
    await fetchCountForUser(user?.id ?? null)
  }, [fetchCountForUser, user?.id])

  const getCartItemQuantity = useCallback(
    (productId: string, variantId?: string) => {
      if (!productId) return 0
      return cartItems.reduce((sum, item) => {
        if (item.product_id !== productId) return sum
        if (variantId && item.variant_id && item.variant_id !== variantId) return sum
        return sum + item.quantity
      }, 0)
    },
    [cartItems]
  )

  const markCartItemAdded = useCallback(
    (productId: string, variantId: string, quantity = 1) => {
      if (!productId) return
      setCartItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.product_id === productId && item.variant_id === variantId
        )
        if (idx >= 0) {
          const next = [...prev]
          next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity }
          return next
        }
        return [...prev, { product_id: productId, variant_id: variantId, quantity }]
      })
      setCartCount((prev) => prev + quantity)
    },
    []
  )

  useEffect(() => {
    if (!authLoaded) return

    const userId = user?.id ?? null
    if (lastFetchedUserIdRef.current !== userId) {
      lastFetchedUserIdRef.current = userId
      if (userId) {
        setCartLoaded(false)
      }
      fetchCountForUser(userId)
    }
  }, [authLoaded, user?.id, fetchCountForUser])

  useEffect(() => {
    const handleCartSync = () => {
      refreshCartCount()
    }

    window.addEventListener('cartUpdated', handleCartSync)
    window.addEventListener('cartParticleLanded', handleCartSync)

    return () => {
      window.removeEventListener('cartUpdated', handleCartSync)
      window.removeEventListener('cartParticleLanded', handleCartSync)
    }
  }, [refreshCartCount])

  return (
    <CartContext.Provider
      value={{
        cartCount,
        cartLoaded,
        cartItems,
        getCartItemQuantity,
        markCartItemAdded,
        refreshCartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) {
    return {
      cartCount: 0,
      cartLoaded: false,
      cartItems: [] as CartItemSummary[],
      getCartItemQuantity: () => 0,
      markCartItemAdded: () => {},
      refreshCartCount: async () => {},
    }
  }
  return ctx
}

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

interface CartContextValue {
  cartCount: number
  cartLoaded: boolean
  refreshCartCount: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user, authLoaded } = useWishlist()
  const [cartCount, setCartCount] = useState(0)
  const [cartLoaded, setCartLoaded] = useState(false)
  const lastFetchedUserIdRef = useRef<string | null | undefined>(undefined)

  const fetchCountForUser = useCallback(async (userId: string | null) => {
    if (!userId) {
      setCartCount(0)
      setCartLoaded(true)
      return
    }

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('cart_items')
        .select('quantity')
        .eq('user_id', userId)

      if (error) throw error
      const total = (data || []).reduce((sum, item: { quantity?: number | null }) => sum + (item.quantity || 0), 0)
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
      refreshCartCount: async () => {},
    }
  }
  return ctx
}

'use client'

import React, { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

interface WishlistContextValue {
  user: SupabaseUser | null
  wishlistedIds: Set<string>
  isLoaded: boolean
  isInWishlist: (productId: string) => boolean
  setWishlisted: (productId: string, active: boolean) => void
  refreshWishlist: () => Promise<void>
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(() => new Set())
  const [isLoaded, setIsLoaded] = useState(false)

  const loadWishlistForUser = useCallback(async (targetUser: SupabaseUser | null) => {
    if (!targetUser) {
      setWishlistedIds(new Set())
      setIsLoaded(true)
      return
    }

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('wishlist_items')
        .select('product_id')
        .eq('user_id', targetUser.id)

      if (error) throw error
      setWishlistedIds(new Set((data || []).map((row: { product_id: string }) => row.product_id)))
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading shared wishlist:', err)
      }
    } finally {
      setIsLoaded(true)
    }
  }, [])

  const refreshWishlist = useCallback(async () => {
    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()
    const activeUser = session?.user ?? null
    setUser(activeUser)
    await loadWishlistForUser(activeUser)
  }, [loadWishlistForUser])

  useEffect(() => {
    let active = true
    const supabase = createClient()

    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!active) return
      const sessionUser = session?.user ?? null
      setUser(sessionUser)
      await loadWishlistForUser(sessionUser)

      const { data: { user: verifiedUser } } = await supabase.auth.getUser()
      if (!active) return
      if (verifiedUser?.id !== sessionUser?.id) {
        setUser(verifiedUser)
        await loadWishlistForUser(verifiedUser)
      }
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      const nextUser = session?.user ?? null
      setUser(nextUser)
      loadWishlistForUser(nextUser)
    })

    const handleWishlistUpdated = () => {
      refreshWishlist()
    }
    window.addEventListener('wishlistUpdated', handleWishlistUpdated)

    return () => {
      active = false
      subscription.unsubscribe()
      window.removeEventListener('wishlistUpdated', handleWishlistUpdated)
    }
  }, [loadWishlistForUser, refreshWishlist])

  const isInWishlist = useCallback(
    (productId: string) => wishlistedIds.has(productId),
    [wishlistedIds]
  )

  const setWishlisted = useCallback((productId: string, active: boolean) => {
    setWishlistedIds((prev) => {
      const next = new Set(prev)
      if (active) {
        next.add(productId)
      } else {
        next.delete(productId)
      }
      return next
    })
  }, [])

  return (
    <WishlistContext.Provider
      value={{
        user,
        wishlistedIds,
        isLoaded,
        isInWishlist,
        setWishlisted,
        refreshWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) {
    return {
      user: null,
      wishlistedIds: new Set<string>(),
      isLoaded: false,
      isInWishlist: () => false,
      setWishlisted: () => {},
      refreshWishlist: async () => {},
    }
  }
  return ctx
}

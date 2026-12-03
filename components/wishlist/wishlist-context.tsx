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
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

interface WishlistContextValue {
  user: SupabaseUser | null
  authLoaded: boolean
  wishlistedIds: Set<string>
  wishlistCount: number
  isLoaded: boolean
  isInWishlist: (productId: string) => boolean
  setWishlisted: (productId: string, active: boolean) => void
  refreshWishlist: () => Promise<void>
  clearSessionState: () => void
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [authLoaded, setAuthLoaded] = useState(false)
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(() => new Set())
  const [isLoaded, setIsLoaded] = useState(false)
  const userIdRef = useRef<string | null>(null)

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
    const {
      data: { session },
    } = await supabase.auth.getSession()
    const activeUser = session?.user ?? null
    userIdRef.current = activeUser?.id ?? null
    setUser(activeUser)
    setAuthLoaded(true)
    await loadWishlistForUser(activeUser)
  }, [loadWishlistForUser])

  const clearSessionState = useCallback(() => {
    userIdRef.current = null
    setUser(null)
    setAuthLoaded(true)
    setWishlistedIds(new Set())
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    let active = true
    const supabase = createClient()

    const init = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!active) return
      const sessionUser = session?.user ?? null
      userIdRef.current = sessionUser?.id ?? null
      setUser(sessionUser)
      setAuthLoaded(true)
      await loadWishlistForUser(sessionUser)

      const {
        data: { user: verifiedUser },
      } = await supabase.auth.getUser()
      if (!active) return
      const verifiedId = verifiedUser?.id ?? null
      if (verifiedId !== (sessionUser?.id ?? null)) {
        userIdRef.current = verifiedId
        setUser(verifiedUser)
        await loadWishlistForUser(verifiedUser)
      } else if (verifiedUser) {
        // Sync updated user metadata without clearing cached counts
        setUser(verifiedUser)
      }
    }

    init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return
      const nextUser = session?.user ?? null
      const nextId = nextUser?.id ?? null
      const userChanged = nextId !== userIdRef.current
      userIdRef.current = nextId
      setUser(nextUser)
      setAuthLoaded(true)
      if (userChanged) {
        setIsLoaded(false)
        loadWishlistForUser(nextUser)
      }
    })

    const handleWishlistSync = () => {
      refreshWishlist()
    }
    window.addEventListener('wishlistUpdated', handleWishlistSync)
    window.addEventListener('wishlistParticleLanded', handleWishlistSync)

    return () => {
      active = false
      subscription.unsubscribe()
      window.removeEventListener('wishlistUpdated', handleWishlistSync)
      window.removeEventListener('wishlistParticleLanded', handleWishlistSync)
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
        authLoaded,
        wishlistedIds,
        wishlistCount: wishlistedIds.size,
        isLoaded,
        isInWishlist,
        setWishlisted,
        refreshWishlist,
        clearSessionState,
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
      authLoaded: false,
      wishlistedIds: new Set<string>(),
      wishlistCount: 0,
      isLoaded: false,
      isInWishlist: () => false,
      setWishlisted: () => {},
      refreshWishlist: async () => {},
      clearSessionState: () => {},
    }
  }
  return ctx
}

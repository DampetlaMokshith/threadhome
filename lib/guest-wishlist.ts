'use client'

const GUEST_WISHLIST_KEY = 'threadhome_guest_wishlist'

export interface GuestWishlistItem {
  productId: string
  productHandle: string
  title: string
  price: number
  image: string
  addedAt: number
}

// Purge any stale guest items so unauthenticated users always have 0 wishlist items
export function getGuestWishlist(): GuestWishlistItem[] {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(GUEST_WISHLIST_KEY)
    } catch {}
  }
  return []
}

export function isGuestWishlisted(_productId: string): boolean {
  return false
}

export function addGuestWishlistItem(_item: Omit<GuestWishlistItem, 'addedAt'>) {
  // Guest wishlisting disabled - user must sign in
}

export function removeGuestWishlistItem(_productId: string) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(GUEST_WISHLIST_KEY)
    } catch {}
  }
}

export function getGuestWishlistCount(): number {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(GUEST_WISHLIST_KEY)
    } catch {}
  }
  return 0
}

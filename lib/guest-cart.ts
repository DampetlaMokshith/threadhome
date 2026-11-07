'use client'

const GUEST_CART_KEY = 'threadhome_guest_cart'

export interface GuestCartItem {
  productId: string
  variantId: string
  title: string
  price: number
  compareAtPrice: number | null
  image: string
  quantity: number
  brand?: string
  addedAt: number
}

// Purge any stale guest items so unauthenticated users always have 0 cart items
export function getGuestCart(): GuestCartItem[] {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(GUEST_CART_KEY)
    } catch {}
  }
  return []
}

export function addGuestCartItem(_item: Omit<GuestCartItem, 'addedAt'>) {
  // Guest cart disabled - user must sign in
}

export function removeGuestCartItem(_productId: string) {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(GUEST_CART_KEY)
    } catch {}
  }
}

export function updateGuestCartQuantity(_productId: string, _quantity: number) {
  // Guest cart disabled
}

export function getGuestCartCount(): number {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(GUEST_CART_KEY)
    } catch {}
  }
  return 0
}

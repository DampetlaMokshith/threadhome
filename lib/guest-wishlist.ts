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

export function getGuestWishlist(): GuestWishlistItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function isGuestWishlisted(productId: string): boolean {
  const items = getGuestWishlist()
  return items.some((item) => item.productId === productId)
}

export function addGuestWishlistItem(item: Omit<GuestWishlistItem, 'addedAt'>) {
  if (typeof window === 'undefined') return
  try {
    const items = getGuestWishlist()
    if (!items.some((i) => i.productId === item.productId)) {
      items.push({ ...item, addedAt: Date.now() })
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(items))
    }
  } catch {}
}

export function removeGuestWishlistItem(productId: string) {
  if (typeof window === 'undefined') return
  try {
    const items = getGuestWishlist().filter((i) => i.productId !== productId)
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(items))
  } catch {}
}

export function getGuestWishlistCount(): number {
  return getGuestWishlist().length
}


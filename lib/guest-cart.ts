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

export function getGuestCart(): GuestCartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function addGuestCartItem(item: Omit<GuestCartItem, 'addedAt'>) {
  if (typeof window === 'undefined') return
  try {
    const items = getGuestCart()
    const existing = items.find((i) => i.productId === item.productId)
    if (existing) {
      existing.quantity += item.quantity
    } else {
      items.push({ ...item, addedAt: Date.now() })
    }
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items))
  } catch {}
}

export function removeGuestCartItem(productId: string) {
  if (typeof window === 'undefined') return
  try {
    const items = getGuestCart().filter((i) => i.productId !== productId)
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items))
  } catch {}
}

export function getGuestCartCount(): number {
  const items = getGuestCart()
  return items.reduce((total, item) => total + item.quantity, 0)
}


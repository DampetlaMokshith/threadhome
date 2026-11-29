'use client'

import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { addToCart } from '@/lib/supabase/cart'
import { getLoginUrl } from '@/lib/auth-redirect'
import { createClient } from '@/lib/supabase/client'

interface StickyHeaderProps {
  title: string
  price: number
  compareAtPrice: number | null
  productId: string
  productImage: string
  brand?: string
  variantId?: string
  isAvailable?: boolean
}

export function StickyHeader({
  title,
  price,
  compareAtPrice,
  productId,
  productImage,
  brand,
  variantId,
  isAvailable = true,
}: StickyHeaderProps) {
  const router = useRouter()
  const saveAmount = compareAtPrice && compareAtPrice > price ? compareAtPrice - price : 0

  const handleBuyNow = async () => {
    if (!isAvailable) {
      toast.error('This product is currently out of stock')
      return
    }

    try {
      // Check if user is logged in
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        toast.error('Please log in', {
          description: 'You need to be logged in to add items to cart',
          action: {
            label: 'Login',
            onClick: () => router.push(getLoginUrl()),
          },
        })
        return
      }

      if (!variantId) {
        toast.error('Product variant not found')
        return
      }

      await addToCart({
        product_id: productId,
        variant_id: variantId,
        title,
        price,
        compare_at_price: compareAtPrice,
        image: productImage,
        quantity: 1,
        brand
      })

      window.dispatchEvent(new Event('cartUpdated'))

      toast.success('Added to cart')
      router.push('/cart')
    } catch (error) {
      console.error('Error adding to cart:', error)
      toast.error('Failed to add to cart')
    }
  }

  return (
    <div
      className="-mt-1 sticky z-40 bg-white backdrop-blur-md"
      style={{ top: 'var(--nav-total-height, 56px)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-2 sm:gap-4">
          {/* Title — truncated on mobile (use <p> so PDP has a single semantic <h1>) */}
          <p className="type-link text-foreground font-medium line-clamp-1 flex-1 min-w-0">{title}</p>

          {/* Price and Buy Button */}
          <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
            <div className="flex items-center gap-1 sm:gap-2">
              {/* Save badge — hidden on mobile to save space */}
              {saveAmount > 0 && (
                <span className="type-small-body hidden sm:inline text-green-600 tabular-nums font-medium">
                  Save ₹{saveAmount.toLocaleString('en-IN')}
                </span>
              )}
              {/* Strikethrough — hidden on mobile */}
              {compareAtPrice && compareAtPrice > price && (
                <span className="type-small-body-14 hidden sm:inline text-gray-400 line-through tabular-nums">
                  ₹{compareAtPrice.toLocaleString('en-IN')}
                </span>
              )}
              <span className="type-large-body text-foreground font-medium whitespace-nowrap tabular-nums tracking-tight">
                ₹{price.toLocaleString('en-IN')}
              </span>
            </div>
            <Button
              onClick={handleBuyNow}
              disabled={!isAvailable}
              className="type-small-body bg-red-600 hover:bg-red-700 disabled:bg-neutral-300 disabled:text-neutral-600 disabled:cursor-not-allowed text-white px-4 sm:px-6 h-9 rounded-[10px] cursor-pointer shadow-sm active:scale-95 transition-all"
            >
              {isAvailable ? 'Buy Now' : 'Out of Stock'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { Delete02Icon, StarIcon } from '@hugeicons/core-free-icons'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { Product } from '@/types/product'
import { addToCart } from '@/lib/supabase/cart'
import { createClient } from '@/lib/supabase/client'
import { useWishlist } from '@/components/wishlist/wishlist-context'
import { useCart } from '@/components/cart/cart-context'
import { useWishlistFlight } from '@/components/wishlist/wishlist-flight-provider'
import { getLoginUrl } from '@/lib/auth-redirect'
import { TextMorph } from '@/components/ui/text-morph'
import { toast } from 'sonner'
import { sound } from '@/lib/sound'
import { formatDisplayLabel } from '@/lib/utils'

interface WishlistItemCardProps {
  product: Product
  
  onRequestRemove: (productId: string) => void
  priority?: boolean
}

export function WishlistItemCard({
  product,
  
  onRequestRemove,
  priority = false,
}: WishlistItemCardProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoaded } = useWishlist()
  const { getCartItemQuantity, markCartItemAdded } = useCart()
  const { triggerFlight } = useWishlistFlight()
  const imageStageRef = useRef<HTMLDivElement>(null)
  const cartBusyRef = useRef(false)
  const [imageLoading, setImageLoading] = useState(!priority)
  const [isCartPending, setIsCartPending] = useState(false)

  if (!product.slug?.current || !product.shopifyProduct?.store) {
    return null
  }

  const store = product.shopifyProduct.store
  const firstVariant = store.variants?.[0]?.store
  const firstVariantId = firstVariant?.gid || ''
  const cartQty = getCartItemQuantity(product._id, firstVariantId)
  const price = firstVariant?.price || store.priceRange.minVariantPrice
  const compareAtPrice = firstVariant?.compareAtPrice || null
  const isAvailable = firstVariant?.inventory?.isAvailable ?? true

  const saveAmount =
    compareAtPrice && compareAtPrice > price ? compareAtPrice - price : 0

  const productUrl = `/products/${product.slug.current}`
  

  const handleProductNavigate = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('product-referrer', pathname)
    }
  }

  const handleAddToCart = async () => {
    if (cartBusyRef.current) return

    if (!isAvailable) {
      toast.error('This product is currently out of stock')
      return
    }

    let activeUser = user
    if (!activeUser && !isLoaded) {
      const supabase = createClient()
      const { data } = await supabase.auth.getSession()
      activeUser = data.session?.user ?? null
    }

    if (!activeUser) {
      sound.error()
      toast.error('Please log in', {
        description: 'You need to be logged in to add items to cart',
        action: {
          label: 'Login',
          onClick: () => router.push(getLoginUrl()),
        },
      })
      return
    }

    const variantId = firstVariant?.gid || store.variants?.[0]?.store?.gid || ''
    if (!variantId) {
      sound.error()
      toast.error('Product variant not found')
      return
    }

    if (imageStageRef.current) {
      const rect = imageStageRef.current.getBoundingClientRect()
      triggerFlight({
        sourceRect: rect,
        imageUrl: store.previewImageUrl || '/placeholder.png',
        productId: product._id,
        title: product.title,
        target: 'cart',
        sourceElement: imageStageRef.current,
        objectFit: 'contain',
      })
    }

    cartBusyRef.current = true
    setIsCartPending(true)
    try {
      await addToCart({
        product_id: product._id,
        variant_id: variantId,
        title: product.title,
        price,
        compare_at_price: compareAtPrice,
        image: store.previewImageUrl,
        quantity: 1,
        brand: product.brand?.name || store.vendor,
      })

      markCartItemAdded(product._id, variantId, 1)
      window.dispatchEvent(new Event('cartUpdated'))
      sound.pop()
      toast.success('Added to cart', {
        description: `${product.title.length > 28 ? `${product.title.slice(0, 28)}...` : product.title} added`,
        action: {
          label: 'View Cart',
          onClick: () => router.push('/cart'),
        },
      })
    } catch (error) {
      sound.error()
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      toast.error('Failed to add to cart', { description: errorMessage })
    } finally {
      cartBusyRef.current = false
      setIsCartPending(false)
    }
  }

  return (
    <article className="group flex flex-col h-full">
      {/* Minimal Borderless Studio Plinth */}
      <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[16px] sm:rounded-[22px] bg-white overflow-hidden transition-shadow duration-300 ">
        {/* Quiet Top Row Overlay: Minimal Index + Discount/Status & Single Remove Action */}
        <div className="pointer-events-none absolute inset-x-2 top-2 sm:inset-x-3.5 sm:top-3 z-10 flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            
            {!isAvailable ? (
              <span className="inline-flex items-center rounded-[8px] sm:rounded-[10px] bg-neutral-100 border border-black/[0.06] px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-neutral-600">
                Sold out
              </span>
            ) : saveAmount > 0 ? (
              <span className="inline-flex items-center rounded-[8px] sm:rounded-[10px] bg-emerald-50/90 border border-emerald-600/15 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium text-emerald-700 tabular-nums truncate">
                ₹{saveAmount.toLocaleString('en-IN')} Off!
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onRequestRemove(product._id)}
            aria-label={`Remove ${product.title} from wishlist`}
            className="pointer-events-auto relative size-8 rounded-full text-neutral-400 hover:text-red-600 hover:bg-red-50/90 active:scale-90 flex items-center justify-center transition-[color,background-color,transform] duration-150 cursor-pointer touch-manipulation after:content-[''] after:absolute after:-inset-1.5 sm:after:hidden"
          >
            <HugeiconsIcon icon={Delete02Icon} className="size-4" />
          </button>
        </div>

        {/* Clean Centered Appliance Cutout */}
        <Link
          href={productUrl}
          onClick={handleProductNavigate}
          className="block w-full h-full"
        >
          <div ref={imageStageRef} className="relative w-full h-full bg-white">
            {imageLoading && (
              <div className="absolute inset-0 bg-[#f5f3f0]/70 animate-pulse" />
            )}
            <Image
              src={store.previewImageUrl || '/placeholder.png'}
              alt={product.title}
              fill
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
              priority={priority}
              loading={priority ? 'eager' : 'lazy'}
              onLoad={() => setImageLoading(false)}
              className={`object-contain mix-blend-multiply p-3 sm:p-3.5 scale-[1.07] transition-opacity duration-300 ${
                imageLoading ? 'opacity-0' : 'opacity-100'
              }`}
            />
          </div>
        </Link>
      </div>

      {/* Open Editorial Metadata & Single Minimal Action Row */}
      <div className="pt-2.5 sm:pt-3.5 px-0.5 sm:px-1.5 flex-1 flex flex-col gap-1 sm:gap-1.5">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 min-h-[16px]">
          <p className="text-[10px] sm:text-xs font-medium tracking-[0.008em] text-neutral-500 truncate">
            {formatDisplayLabel(product.brand?.name)}
            {product.brand?.name && product.category?.name ? ' · ' : ''}
            {formatDisplayLabel(product.category?.name)}
          </p>

          {product.averageRating > 0 && (
            <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs font-medium text-neutral-700 tabular-nums shrink-0">
              <HugeiconsIcon
                icon={StarIcon}
                size={11}
                className="fill-[#f5b400] text-[#f5b400]"
              />
              {product.averageRating.toFixed(1)}
            </span>
          )}
        </div>

        <Link
          href={productUrl}
          onClick={handleProductNavigate}
          className="block w-fit max-w-full"
        >
          <h2 className="text-[13px] sm:text-base font-medium leading-[1.35] sm:leading-[1.42] tracking-[0.005em] text-neutral-950 line-clamp-2 text-pretty hover:text-neutral-600 transition-colors">
            {product.title}
          </h2>
        </Link>

        <div className="mt-auto pt-2 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap min-w-0">
            <span className="text-[15px] sm:text-[17px] font-medium leading-none text-neutral-950 tabular-nums tracking-[-0.01em]">
              ₹{price.toLocaleString('en-IN')}
            </span>
            {compareAtPrice && compareAtPrice > price && (
              <span className="text-[11px] sm:text-xs leading-none text-neutral-400 tabular-nums relative inline-block after:content-[''] after:pointer-events-none after:absolute after:-inset-x-0.5 after:top-1/2 after:h-[1.25px] after:-translate-y-1/2 after:bg-neutral-400">
                ₹{compareAtPrice.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          {cartQty > 0 ? (
            <button
              type="button"
              onClick={() => router.push('/cart')}
              className="w-full sm:w-auto h-8 sm:h-9 px-3 sm:px-4 rounded-[9px] sm:rounded-[10px] bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 shrink-0 transition-[background-color,transform] duration-150 active:scale-[0.96] cursor-pointer touch-manipulation"
              aria-label={`Go to cart (${cartQty} in cart)`}
            >
              <span>Go to cart</span>
              <span className="size-4 sm:size-5 rounded-full bg-white text-black text-[10px] sm:text-[11px] font-medium flex items-center justify-center tabular-nums">
                <TextMorph>{cartQty}</TextMorph>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!isAvailable || isCartPending}
              aria-busy={isCartPending}
              className="w-full sm:w-auto h-8 sm:h-9 px-3 sm:px-4 rounded-[9px] sm:rounded-[10px] bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 shrink-0 transition-[background-color,transform,opacity] duration-150 active:scale-[0.96] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer touch-manipulation"
            >
              <Trolley01DuotoneIcon
                size={13}
                primaryColor="#ffffff"
                secondaryColor="rgba(255,255,255,0.65)"
                strokeWidth={2}
                className="shrink-0"
              />
              <span>
                {!isAvailable ? 'Sold Out' : isCartPending ? 'Adding...' : 'Add to Cart'}
              </span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}

export function WishlistItemSkeleton() {
  return (
    <div className="flex flex-col h-full">
      <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[16px] sm:rounded-[22px] bg-[#fafaf9] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#f5f3f0]/70 via-white/80 to-[#f5f3f0]/70 bg-[length:200%_100%] animate-shimmer" />
      </div>
      <div className="pt-2.5 sm:pt-3.5 px-0.5 sm:px-1.5 flex-1 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 min-h-[16px]">
          <div className="h-3 w-20 sm:w-24 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
          <div className="h-3 w-7 sm:w-8 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
        </div>
        <div className="h-4 w-4/5 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
        <div className="mt-auto pt-2 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div className="h-5 w-20 sm:w-24 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
          <div className="h-8 sm:h-9 w-full sm:w-28 bg-[#e7e5e0] rounded-[9px] sm:rounded-[10px] animate-pulse shrink-0" />
        </div>
      </div>
    </div>
  )
}

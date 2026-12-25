'use client'

import { useState, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { FavouriteIcon, StarIcon, Delete02Icon } from '@hugeicons/core-free-icons'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { Product } from '@/types/product'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import HoldButton from '@/components/HoldButton'
import { toast } from 'sonner'
import { addToWishlist, removeFromWishlist } from '@/lib/supabase/wishlist'
import { addToCart } from '@/lib/supabase/cart'
import { createClient } from '@/lib/supabase/client'
import { useWishlist } from '@/components/wishlist/wishlist-context'
import { useCart } from '@/components/cart/cart-context'
import { useWishlistFlight } from '@/components/wishlist/wishlist-flight-provider'
import { getLoginUrl } from '@/lib/auth-redirect'
import { AppTooltip } from '@/components/ui/tooltip'
import { TextMorph } from '@/components/ui/text-morph'
import { sound } from '@/lib/sound'
import { formatDisplayLabel } from '@/lib/utils'

interface ProductCardProps {
  product: Product
  onAddToCart?: (productId: string) => void
  onToggleWishlist?: (productId: string) => void
  isInWishlist?: boolean
  priority?: boolean
  variant?: 'default' | 'framed'
}

export default function ProductCard({ 
  product, 
  onAddToCart,
  onToggleWishlist,
  isInWishlist = false,
  priority = false,
  variant = 'default',
}: ProductCardProps) {
  const isFramed = variant === 'framed'
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoaded, isInWishlist: isInContextWishlist, setWishlisted } = useWishlist()
  const { getCartItemQuantity, markCartItemAdded } = useCart()
  const { triggerFlight } = useWishlistFlight()
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const wishlistBusyRef = useRef(false)
  const cartBusyRef = useRef(false)
  const [imageLoading, setImageLoading] = useState(!priority)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [isWishlistPending, setIsWishlistPending] = useState(false)
  const [isCartPending, setIsCartPending] = useState(false)

  const isWishlisted = onToggleWishlist ? isInWishlist : isInContextWishlist(product._id)

  // Safely handle missing data
  if (!product.slug?.current || !product.shopifyProduct?.store) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Product missing required data:', product._id)
    }
    return null
  }

  const store = product.shopifyProduct.store
  const firstVariant = store.variants?.[0]?.store
  const firstVariantId = firstVariant?.gid || ''
  const cartQty = getCartItemQuantity(product._id, firstVariantId)
  
  // Get pricing from the first variant or product price range
  const price = firstVariant?.price || store.priceRange.minVariantPrice
  const compareAtPrice = firstVariant?.compareAtPrice || null
  const isAvailable = firstVariant?.inventory?.isAvailable ?? true
  
  // Calculate discount
  const saveAmount = compareAtPrice && compareAtPrice > price
    ? compareAtPrice - price
    : 0

  const handleWishlistClick = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (onToggleWishlist) {
      // If callback provided, use it (for wishlist page)
      onToggleWishlist(product._id)
      return
    }

    if (wishlistBusyRef.current) return

    // Check if user is logged in (reuse shared context user when loaded)
    let activeUser = user
    if (!activeUser && !isLoaded) {
      const supabase = createClient()
      const { data } = await supabase.auth.getSession()
      activeUser = data.session?.user ?? null
    }

    if (!activeUser) {
      sound.error()
      toast.error('Please log in', {
        description: 'You need to be logged in to add items to your wishlist',
        action: {
          label: 'Login',
          onClick: () => router.push(getLoginUrl()),
        },
      })
      return
    }

    if (isWishlisted) {
      // Show confirmation dialog before removing
      setConfirmDialogOpen(true)
      return
    }

    // Trigger Motion arc flight animation immediately from card image to navbar wishlist
    if (imageContainerRef.current) {
      const rect = imageContainerRef.current.getBoundingClientRect()
      triggerFlight({
        sourceRect: rect,
        imageUrl: store.previewImageUrl || '/placeholder.png',
        productId: product._id,
        title: product.title,
        sourceElement: imageContainerRef.current,
        objectFit: 'cover',
      })
    }

    // Optimistically update shared wishlist context & play click feedback
    sound.wishlist()
    setWishlisted(product._id, true)
    wishlistBusyRef.current = true
    setIsWishlistPending(true)

    // Add to wishlist directly in Supabase
    try {
      await addToWishlist({
        product_id: product._id,
        product_handle: product.slug.current,
        title: product.title,
        price: firstVariant?.price || store.priceRange.minVariantPrice,
        image: store.previewImageUrl || ''
      })
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('wishlistUpdated'))
      toast.success('Added to wishlist', {
        description: `${product.title.length > 28 ? product.title.slice(0, 28) + '...' : product.title} saved`,
        action: {
          label: 'View Wishlist',
          onClick: () => router.push('/wishlist'),
        },
      })
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('❌ Error updating wishlist:', error)
      setWishlisted(product._id, false)
      sound.error()
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      toast.error('Failed to add to wishlist', {
        description: errorMessage
      })
    } finally {
      wishlistBusyRef.current = false
      setIsWishlistPending(false)
    }
  }

  const confirmRemoveFromWishlist = async () => {
    if (wishlistBusyRef.current) return
    wishlistBusyRef.current = true
    setIsWishlistPending(true)
    try {
      let activeUser = user
      if (!activeUser && !isLoaded) {
        const supabase = createClient()
        const { data } = await supabase.auth.getSession()
        activeUser = data.session?.user ?? null
      }

      if (activeUser) {
        await removeFromWishlist(product._id)
      }

      setWishlisted(product._id, false)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('wishlistUpdated'))
      
      const truncatedTitle = product.title.length > 28 
        ? product.title.substring(0, 28) + '...' 
        : product.title
      
      toast.success('Removed from wishlist', {
        description: `${truncatedTitle} removed`,
        action: {
          label: 'View Wishlist',
          onClick: () => router.push('/wishlist'),
        },
      })
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error removing from wishlist:', error)
      toast.error('Failed to remove from wishlist')
    } finally {
      wishlistBusyRef.current = false
      setIsWishlistPending(false)
      setConfirmDialogOpen(false)
    }
  }

  const cancelRemoveFromWishlist = () => {
    setConfirmDialogOpen(false)
    // Keep isWishlisted as true - don't change it
  }

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (cartBusyRef.current) return

    if (!isAvailable) {
      toast.error('This product is currently out of stock')
      return
    }

    // Check if user is logged in (reuse shared context user when loaded)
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

    // Trigger Motion arc flight animation from card image to navbar CART button
    if (imageContainerRef.current) {
      const rect = imageContainerRef.current.getBoundingClientRect()
      triggerFlight({
        sourceRect: rect,
        imageUrl: store.previewImageUrl || '/placeholder.png',
        productId: product._id,
        title: product.title,
        target: 'cart',
        sourceElement: imageContainerRef.current,
        objectFit: 'cover',
      })
    }

    cartBusyRef.current = true
    setIsCartPending(true)
    try {
      await addToCart({
        product_id: product._id,
        variant_id: variantId,
        title: product.title,
        price: firstVariant?.price || store.priceRange.minVariantPrice,
        compare_at_price: firstVariant?.compareAtPrice || null,
        image: store.previewImageUrl,
        quantity: 1,
        brand: product.brand?.name || store.vendor
      })

      // Dispatch event to update navbar badge
      markCartItemAdded(product._id, variantId, 1)
      window.dispatchEvent(new Event('cartUpdated'))
      sound.pop()
      toast.success('Added to cart', {
        description: `${product.title.length > 28 ? product.title.slice(0, 28) + '...' : product.title} added`,
        action: {
          label: 'View Cart',
          onClick: () => router.push('/cart'),
        },
      })
      onAddToCart?.(product._id)
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('❌ Error adding to cart:', error)
      sound.error()
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      toast.error('Failed to add to cart', { description: errorMessage })
    } finally {
      cartBusyRef.current = false
      setIsCartPending(false)
    }
  }

  const handleProductClick = () => {
    // Store the current pathname as referrer
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('product-referrer', pathname)
    }
  }

  const productUrl = `/products/${product.slug.current}`

  return (
    <article
      className={
        isFramed
          ? 'group relative h-full flex flex-col rounded-[22px] bg-white border border-black/[0.07] [@media(hover:hover)_and_(pointer:fine)]:hover:border-black/[0.18] p-3 sm:p-3.5 transition-[border-color] duration-200'
          : 'group relative h-full flex flex-col'
      }
    >
      {/* Minimal Studio Plinth */}
      <div
        className={
          isFramed
            ? 'relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[12px] sm:rounded-[14px] bg-[#fafaf9] border border-black/[0.04] overflow-hidden shrink-0'
            : 'relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[16px] sm:rounded-[22px] bg-white overflow-hidden'
        }
      >
        {/* Quiet Top Row Overlay: Discount/Status & Wishlist Heart */}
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

          <AppTooltip
            content={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            side="left"
          >
            <button
              type="button"
              onClick={handleWishlistClick}
              disabled={isWishlistPending}
              aria-busy={isWishlistPending}
              className="pointer-events-auto relative size-8 rounded-full flex items-center justify-center transition-[color,background-color,transform] duration-150 hover:bg-neutral-100/80 active:scale-90 cursor-pointer disabled:opacity-60 disabled:cursor-wait touch-manipulation after:content-[''] after:absolute after:-inset-1.5 sm:after:hidden"
              aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
            >
              <HugeiconsIcon
                icon={FavouriteIcon}
                className={`size-4 transition-colors duration-150 ${
                  isWishlisted ? 'fill-[#e11d48] text-[#e11d48]' : 'text-neutral-400 hover:text-neutral-950'
                }`}
              />
            </button>
          </AppTooltip>
        </div>

        {/* Clean Centered Appliance Cutout */}
        <Link href={productUrl} onClick={handleProductClick} className="block w-full h-full">
          <div
            ref={imageContainerRef}
            className={`relative w-full h-full ${isFramed ? 'bg-[#fafaf9]' : 'bg-white'}`}
          >
            {imageLoading && (
              <div className="absolute inset-0 bg-[#f5f3f0]/70 animate-pulse" />
            )}
            <Image
              src={store.previewImageUrl || '/placeholder.png'}
              alt={product.title}
              fill
              className={`object-contain p-3 sm:p-3.5 scale-[1.07] transition-opacity duration-300 ${
                isFramed ? 'mix-blend-multiply' : ''
              } ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
              onLoad={() => setImageLoading(false)}
              sizes={
                isFramed
                  ? '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw'
                  : '(max-width: 639px) 100vw, 50vw'
              }
              priority={priority}
              fetchPriority={priority ? 'high' : undefined}
              loading={priority ? 'eager' : 'lazy'}
            />
          </div>
        </Link>
      </div>

      {/* Open Editorial Metadata & Single Minimal Action Row */}
      <div className={`pt-2.5 sm:pt-3.5 px-0.5 sm:px-1.5 flex-1 flex flex-col gap-1 sm:gap-1.5 ${isFramed ? 'pb-1' : ''}`}>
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

        <Link href={productUrl} onClick={handleProductClick} className="block w-fit max-w-full">
          <h3 className="text-[13px] sm:text-base font-medium leading-[1.35] sm:leading-[1.42] tracking-[0.005em] text-neutral-950 line-clamp-2 text-pretty hover:text-neutral-600 transition-colors">
            {product.title}
          </h3>
        </Link>

        <div className="mt-auto pt-2 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5">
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
              aria-label={isAvailable ? `Add ${product.title} to cart` : `${product.title} is out of stock`}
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

      {/* Confirmation Dialog for Removal */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={(open) => {
        if (!open) cancelRemoveFromWishlist()
      }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left">Remove from wishlist?</AlertDialogTitle>
            <AlertDialogDescription className="text-left">
              Do you want to remove{' '}
              <span className="font-medium">
                {product.title.length > 40
                  ? product.title.substring(0, 40) + '...'
                  : product.title}
              </span>
              {' '}from wishlist?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
            <AlertDialogCancel 
              onClick={cancelRemoveFromWishlist}
              className="w-full rounded-[14px] border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 font-medium h-11 text-[15px] transition-colors"
            >
              Close
            </AlertDialogCancel>
            <HoldButton
              doneLabel="Removed"
              backgroundColor="#27272a"
              fillColor="#ef4444"
              textColor="#f5f5f5"
              fillTextColor="#ffffff"
              size="md"
              radius={14}
              fillDirection="right"
              holdTime={2000}
              releaseTime={200}
              pressScale={0.97}
              wave
              waveAmplitude={6}
              glow
              resetAfter={1200}
              icon={<HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />}
              doneIcon={<HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />}
              onHold={() => {
                setTimeout(() => {
                  confirmRemoveFromWishlist()
                }, 350)
              }}
              onTap={() => {
                toast.info('Press and hold to remove from wishlist')
              }}
              className="w-full"
            >
              Hold to remove
            </HoldButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}

'use client'

import { useState, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { FavouriteIcon, StarIcon, Delete02Icon } from '@hugeicons/core-free-icons'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { Badge } from '@/components/ui/badge'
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
import { useWishlistFlight } from '@/components/wishlist/wishlist-flight-provider'
import { getLoginUrl } from '@/lib/auth-redirect'
import { AppTooltip } from '@/components/ui/tooltip'
import { sound } from '@/lib/sound'

interface ProductCardProps {
  product: Product
  onAddToCart?: (productId: string) => void
  onToggleWishlist?: (productId: string) => void
  isInWishlist?: boolean
  priority?: boolean
}

export default function ProductCard({ 
  product, 
  onAddToCart,
  onToggleWishlist,
  isInWishlist = false,
  priority = false,
}: ProductCardProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoaded, isInWishlist: isInContextWishlist, setWishlisted } = useWishlist()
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
  
  // Get pricing from the first variant or product price range
  const price = firstVariant?.price || store.priceRange.minVariantPrice
  const compareAtPrice = firstVariant?.compareAtPrice || null
  const isAvailable = firstVariant?.inventory?.isAvailable ?? true
  
  // Calculate discount
  const saveAmount = compareAtPrice && compareAtPrice > price
    ? compareAtPrice - price
    : 0
  
  const discountPercentage = saveAmount > 0
    ? Math.round((saveAmount / compareAtPrice!) * 100)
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
    <div className="group relative h-full">
      <div className="relative h-full bg-white rounded-[20px] border border-black/[0.07] hover:border-black/[0.18] transition-[border-color] duration-200 flex flex-col justify-between overflow-hidden">
        {/* Image Pedestal */}
        <div className="p-2.5 pb-0">
          <div className="relative aspect-[4/3] w-full rounded-[14px] bg-[#f5f3f0] overflow-hidden">
            {/* Minimal Single Status Badge (Out of Stock takes priority over Discount %) */}
            {!isAvailable ? (
              <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
                <Badge className="bg-neutral-900/90 text-white border-0 px-2.5 py-1 rounded-full text-[11px] font-medium">
                  Out of stock
                </Badge>
              </div>
            ) : discountPercentage > 0 ? (
              <div className="pointer-events-none absolute top-2.5 left-2.5 z-10">
                <span className="inline-flex items-center rounded-full bg-white/95 backdrop-blur-xs border border-black/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-neutral-900 tabular-nums shadow-2xs">
                  -{discountPercentage}%
                </span>
              </div>
            ) : null}

            {/* Wishlist Button — Always accessible on mobile & desktop */}
            <AppTooltip
              content={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              side="left"
            >
              <button
                type="button"
                onClick={handleWishlistClick}
                disabled={isWishlistPending}
                aria-busy={isWishlistPending}
                className="absolute top-2.5 right-2.5 z-10 size-9 rounded-full bg-white/95 backdrop-blur-xs border border-black/[0.06] flex items-center justify-center shadow-2xs transition-[transform,background-color] duration-150 hover:bg-white active:scale-90 cursor-pointer disabled:opacity-60 disabled:cursor-wait after:content-[''] after:absolute after:-inset-1.5 sm:after:hidden"
                aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
              >
                <HugeiconsIcon
                  icon={FavouriteIcon}
                  size={17}
                  className={`transition-all duration-200 ${
                    isWishlisted ? 'fill-neutral-950 text-neutral-950 scale-105' : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                />
              </button>
            </AppTooltip>

            {/* Product Image Link */}
            <Link href={productUrl} onClick={handleProductClick} className="block w-full h-full">
              <div ref={imageContainerRef} className="relative w-full h-full bg-white">
                {imageLoading && (
                  <div className="absolute inset-0 bg-[#f5f3f0] animate-pulse" />
                )}
                <Image
                  src={store.previewImageUrl || '/placeholder.png'}
                  alt={product.title}
                  fill
                  className={`object-contain p-4 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04] ${
                    imageLoading ? 'opacity-0' : 'opacity-100'
                  }`}
                  onLoad={() => setImageLoading(false)}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  priority={priority}
                  fetchPriority={priority ? 'high' : undefined}
                  loading={priority ? 'eager' : 'lazy'}
                />
              </div>
            </Link>
          </div>
        </div>

        {/* Product Info & Action Footer */}
        <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
          <Link href={productUrl} onClick={handleProductClick} className="block space-y-1.5">
            {/* Brand + Category & Rating Row */}
            <div className="flex items-center justify-between gap-2 min-h-[18px]">
              {(product.brand?.name || product.category?.name) ? (
                <p className="text-xs font-medium text-muted-foreground capitalize truncate">
                  {product.brand?.name}
                  {product.brand?.name && product.category?.name ? ' · ' : ''}
                  {product.category?.name}
                </p>
              ) : (
                <span />
              )}

              {product.averageRating > 0 && (
                <div className="inline-flex items-center gap-1 shrink-0">
                  <HugeiconsIcon
                    icon={StarIcon}
                    size={13}
                    className="fill-[#f5b400] text-[#f5b400]"
                  />
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {product.averageRating.toFixed(1)}
                  </span>
                </div>
              )}
            </div>

            {/* Title */}
            <h3 className="text-[15px] font-medium leading-[1.35] text-foreground line-clamp-2 min-h-[2.7rem] text-pretty">
              {product.title}
            </h3>
          </Link>

          {/* Pricing & Add to Cart Row */}
          <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2.5">
            <Link href={productUrl} onClick={handleProductClick} className="min-w-0">
              <div className="text-[17px] sm:text-lg font-medium leading-none text-foreground tabular-nums tracking-tight">
                ₹{price.toLocaleString('en-IN')}
              </div>
              {(compareAtPrice && compareAtPrice > price) ? (
                <div className="flex items-center gap-1.5 mt-1 text-[11px] tabular-nums">
                  <span className="text-muted-foreground line-through">
                    ₹{compareAtPrice.toLocaleString('en-IN')}
                  </span>
                  {saveAmount > 0 && (
                    <span className="font-medium text-emerald-700 truncate">
                      Save ₹{saveAmount.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-muted-foreground mt-1">
                  2-year warranty
                </div>
              )}
            </Link>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!isAvailable || isCartPending}
              aria-busy={isCartPending}
              className="relative size-10 rounded-[12px] bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] inline-flex items-center justify-center shrink-0 transition-[background-color,transform] duration-150 active:scale-[0.96] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer after:content-[''] after:absolute after:-inset-1 sm:after:hidden"
              aria-label={isAvailable ? `Add ${product.title} to cart` : `${product.title} is out of stock`}
            >
              <Trolley01DuotoneIcon
                size={17}
                primaryColor="#ffffff"
                secondaryColor="rgba(255,255,255,0.65)"
                strokeWidth={2}
                className="shrink-0"
              />
            </button>
          </div>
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
    </div>
  )
}

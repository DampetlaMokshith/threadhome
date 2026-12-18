'use client'

import { useState, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { FavouriteIcon, ShoppingCart01Icon, StarIcon, Delete02Icon } from '@hugeicons/core-free-icons'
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

  // Parse tags from comma-separated string
  const tags = store.tags ? store.tags.split(',').map(t => t.trim()).filter(Boolean) : []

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

    // Optimistically update shared wishlist context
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
      sound.wishlist()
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
    <div className="group relative">
      <div className="relative bg-white rounded-[18px] overflow-hidden shadow-[0_10px_50px_0_rgba(0,0,0,0.1)] transition-shadow duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]">
        {/* Image Container */}
        <div className="relative aspect-square bg-gray-100 overflow-hidden">
          {/* Stacked Discount & Stock Badges (prevent overlap) */}
          {(discountPercentage > 0 || !isAvailable) && (
            <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5">
              {discountPercentage > 0 && saveAmount > 0 && (
                <Badge className="bg-black px-2.5 py-1 rounded-[6px]">
                  <span className="type-body-12 text-white tabular-nums">
                    Save ₹{saveAmount.toLocaleString('en-IN')}
                  </span>
                </Badge>
              )}
              {!isAvailable && (
                <Badge variant="destructive" className="type-body-12 px-2.5 py-1 rounded-[6px]">
                  Out of Stock
                </Badge>
              )}
            </div>
          )}

          {/* Wishlist Button (sibling outside Link to avoid nested interactive elements) */}
          <AppTooltip
            content={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            side="left"
          >
            <button
              type="button"
              onClick={handleWishlistClick}
              disabled={isWishlistPending}
              aria-busy={isWishlistPending}
              className={`absolute top-3 right-3 z-10 bg-white p-2 rounded-[6px] shadow-md [@media(hover:hover)_and_(pointer:fine)]:hover:shadow-lg transition-[transform,opacity,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-90 cursor-pointer disabled:opacity-60 disabled:cursor-wait after:content-[''] after:absolute after:-inset-1.5 sm:after:hidden ${
                isWishlisted ? 'opacity-100' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
              }`}
              aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
            >
              <HugeiconsIcon
                icon={FavouriteIcon}
                size={18}
                className={`transition-all duration-200 ${
                  isWishlisted ? 'fill-black text-black scale-105' : 'text-gray-600 hover:text-black'
                }`}
              />
            </button>
          </AppTooltip>

          {/* Product Image Link */}
          <Link href={productUrl} onClick={handleProductClick} className="block w-full h-full">
            <div ref={imageContainerRef} className="relative w-full h-full">
              {imageLoading && (
                <div className="absolute inset-0 bg-gray-200 animate-pulse" />
              )}
              <Image
                src={store.previewImageUrl || '/placeholder.png'}
                alt={product.title}
                fill
                className={`object-cover transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105 ${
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

        {/* Product Info */}
        <div className="p-4 space-y-2">
          <Link href={productUrl} onClick={handleProductClick} className="block space-y-2">
            {/* Brand and Category */}
            {(product.brand?.name || product.category?.name) && (
              <p className="type-link-12 text-gray-500 uppercase tracking-wide">
                {product.brand?.name}{product.brand?.name && product.category?.name ? ' ' : ''}{product.category?.name}
              </p>
            )}

            {/* Title */}
            <h3 className="type-small-body text-foreground line-clamp-2 min-h-[2.5rem] text-pretty">
              {product.title}
            </h3>

            {/* Ratings */}
            {product.averageRating > 0 && (
              <div className="flex items-center gap-1">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <HugeiconsIcon
                      icon={StarIcon}
                      key={i}
                      size={12}
                      className={`${
                        i < Math.floor(product.averageRating)
                          ? 'fill-black text-black'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="type-body-12-400 text-gray-600 tabular-nums">
                  ({product.totalReviews || 0})
                </span>
              </div>
            )}

            {/* Tags */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {tags.slice(0, 2).map((tag, index) => (
                  <span
                    key={index}
                    className="type-body-12 bg-black text-white px-2 py-0.5 rounded-md"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </Link>

          {/* Pricing & Add to Cart Row (sibling button outside Link) */}
          <div className="pt-0 space-y-1">
            <div className="flex items-center justify-between">
              <Link href={productUrl} onClick={handleProductClick} className="flex items-baseline gap-2">
                <span className="type-large-body text-foreground tabular-nums tracking-tight">
                  ₹{price.toLocaleString('en-IN')}
                </span>
                {compareAtPrice && compareAtPrice > price && (
                  <span className="type-small-body-14 text-gray-400 line-through tabular-nums">
                    ₹{compareAtPrice.toLocaleString('en-IN')}
                  </span>
                )}
              </Link>
              {/* Add to Cart Icon Button */}
              <AppTooltip
                content={isAvailable ? 'Add to cart' : 'Out of stock'}
                side="top"
              >
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!isAvailable || isCartPending}
                  aria-busy={isCartPending}
                  className="relative bg-[#27272a] p-2 rounded-md hover:bg-[#3f3f46] transition-colors active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg cursor-pointer after:content-[''] after:absolute after:-inset-1.5 sm:after:hidden"
                  aria-label={`Add ${product.title} to cart`}
                >
                  <HugeiconsIcon icon={ShoppingCart01Icon} size={16} className="text-white" />
                </button>
              </AppTooltip>
            </div>
            <p className="type-body-12-400 text-gray-500">*Incl. of all taxes</p>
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

'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  Delete02Icon,
  FavouriteIcon,
  StarIcon,
} from '@hugeicons/core-free-icons'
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
import { Button } from '@/components/ui/button'
import { QuantityStepperButton } from '@/components/ui/quantity-stepper-button'
import { SwipeButton } from '@/components/ui/swipe-button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { ShareProductDialog } from './share-product-dialog'
import { TextMorph } from '@/components/ui/text-morph'
// Hugeicons used
import { addToCart, getCartItems, updateCartItemQuantity } from '@/lib/supabase/cart'
import { addToWishlist, removeFromWishlist, isInWishlist as checkIsInWishlist } from '@/lib/supabase/wishlist'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { sound } from '@/lib/sound'
import { useWishlistFlight } from '@/components/wishlist/wishlist-flight-provider'
import { getLoginUrl } from '@/lib/auth-redirect'
import { AppTooltip } from '@/components/ui/tooltip'

interface ProductVariantOption {
  id?: number
  gid: string
  title: string
  price: number
  compareAtPrice: number | null
  inventory?: {
    isAvailable?: boolean
  }
}

interface ProductActionsProps {
  productId?: string
  productTitle: string
  productImage: string
  productUrl: string
  price: number
  compareAtPrice: number | null
  averageRating: number
  totalReviews: number
  brand?: { name: string; logo?: unknown }
  category?: { name: string }
  tags?: string[]
  deliveryInfo?: string
  supportInfo?: string
  variantId?: string
  variants?: ProductVariantOption[]
  isAvailable?: boolean
  productHandle?: string
}

export function ProductActions({
  productId,
  productTitle,
  productImage,
  productUrl,
  price,
  compareAtPrice,
  averageRating,
  totalReviews,
  brand,
  category,
  tags = [],
  deliveryInfo,
  supportInfo,
  variantId,
  variants = [],
  isAvailable = true,
  productHandle,
}: ProductActionsProps) {
  const { triggerFlight } = useWishlistFlight()
  const router = useRouter()
  const [selectedVariantId, setSelectedVariantId] = useState(variantId || variants[0]?.gid || '')
  const [quantity, setQuantity] = useState(1)
  const [isInCart, setIsInCart] = useState(false)
  const [cartItemQuantity, setCartItemQuantity] = useState<number>(0)
  const [isInWishlist, setIsInWishlist] = useState(false)
  const [confirmWishlistRemoveOpen, setConfirmWishlistRemoveOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const quantitySeqRef = useRef(0)
  const wishlistBusyRef = useRef(false)

  const selectedVariant = variants.find((v) => v.gid === selectedVariantId)
  const activeVariantId = selectedVariant?.gid || variantId || ''
  const activePrice = selectedVariant?.price ?? price
  const activeCompareAtPrice = selectedVariant ? selectedVariant.compareAtPrice : compareAtPrice
  const activeIsAvailable = selectedVariant?.inventory?.isAvailable ?? isAvailable
  const selectableVariants = variants.filter(
    (v) => v.title && v.title.toLowerCase() !== 'default title'
  )

  // Check wishlist and cart status on mount & updates
  useEffect(() => {
    let active = true
    const checkStatus = async () => {
      if (!productId) return
      try {
        const supabase = createClient()
        const { data: { session } } = await supabase.auth.getSession()
        if (!active) return

        if (session?.user) {
          const [inWishlist, items] = await Promise.all([
            checkIsInWishlist(productId),
            getCartItems(),
          ])
          if (!active) return
          setIsInWishlist(inWishlist)

          const found = items.find(
            (i) =>
              i.product_id === productId &&
              (!activeVariantId || !i.variant_id || i.variant_id === activeVariantId)
          )
          if (found) {
            setIsInCart(true)
            setCartItemQuantity(found.quantity)
            setQuantity(found.quantity)
          } else {
            setIsInCart(false)
            setCartItemQuantity(0)
            setQuantity(1)
          }
        } else {
          setIsInWishlist(false)
          setIsInCart(false)
          setCartItemQuantity(0)
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') console.error('Error checking cart/wishlist:', err)
      }
    }

    checkStatus()

    const handleUpdate = () => {
      checkStatus()
    }
    window.addEventListener('cartUpdated', handleUpdate)
    window.addEventListener('wishlistUpdated', handleUpdate)

    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        checkStatus()
      }
    })

    return () => {
      active = false
      window.removeEventListener('cartUpdated', handleUpdate)
      window.removeEventListener('wishlistUpdated', handleUpdate)
      subscription.unsubscribe()
    }
  }, [productId, activeVariantId])

  const saveAmount =
    activeCompareAtPrice && activeCompareAtPrice > activePrice
      ? activeCompareAtPrice - activePrice
      : 0

  const handleQuantityChange = async (newVal: number) => {
    setQuantity(newVal)

    // If product variant is already in cart, update Supabase with last-write-wins sequence guard
    if (isInCart && productId) {
      const seq = ++quantitySeqRef.current
      setCartItemQuantity(newVal)
      try {
        await updateCartItemQuantity(productId, newVal, activeVariantId || undefined)
        if (seq === quantitySeqRef.current) {
          window.dispatchEvent(new Event('cartUpdated'))
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') console.error('Error updating cart quantity:', error)
        toast.error('Failed to update cart quantity')
      }
    }
  }

  const handleAddToCart = async (): Promise<boolean> => {
    if (isLoading) return false

    if (!activeIsAvailable) {
      toast.error('This product is currently out of stock')
      return false
    }

    if (!productId || !activeVariantId) {
      toast.error('Product information missing')
      return false
    }

    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session?.user) {
      sound.error()
      toast.error('Please log in', {
        description: 'You need to be logged in to add items to cart',
        action: {
          label: 'Login',
          onClick: () => router.push(getLoginUrl()),
        },
      })
      return false
    }

    // Trigger Motion arc flight animation from main product image to navbar CART button
    const mainImgEl = document.querySelector('[data-product-main-image="true"]')
    if (mainImgEl && productImage) {
      const rect = mainImgEl.getBoundingClientRect()
      triggerFlight({
        sourceRect: rect,
        imageUrl: productImage,
        productId,
        title: productTitle,
        target: 'cart',
        sourceElement: mainImgEl,
        objectFit: 'contain',
      })
    }

    setIsLoading(true)

    try {
      await addToCart({
        product_id: productId,
        variant_id: activeVariantId,
        title:
          selectedVariant && selectableVariants.length > 1
            ? `${productTitle} (${selectedVariant.title})`
            : productTitle,
        price: activePrice,
        compare_at_price: activeCompareAtPrice,
        image: productImage,
        quantity: quantity,
        brand: brand?.name || ''
      })

      const newQty = (cartItemQuantity > 0 ? cartItemQuantity + quantity : quantity)
      setCartItemQuantity(newQty)
      setQuantity(newQty)
      setIsInCart(true)
      window.dispatchEvent(new Event('cartUpdated'))
      sound.pop()
      toast.success('Added to cart', {
        description: `${productTitle.length > 28 ? productTitle.slice(0, 28) + '...' : productTitle} added`,
        action: {
          label: 'View Cart',
          onClick: () => { window.location.href = '/cart' },
        },
      })
      return true
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error adding to cart:', error)
      sound.error()
      const errorMessage = error instanceof Error ? error.message : 'Failed to add to cart'
      toast.error(errorMessage)
      return false
    } finally {
      wishlistBusyRef.current = false
      setIsLoading(false)
    }
  }

  const handleGoToCart = () => {
    window.location.href = '/cart'
  }

  const handleWishlist = async () => {
    if (!productId || !productHandle || wishlistBusyRef.current) return

    const supabase = createClient()
    const { data: { session } } = await supabase.auth.getSession()

    if (!session?.user) {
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

    if (isInWishlist) {
      setConfirmWishlistRemoveOpen(true)
      return
    }

    wishlistBusyRef.current = true
    sound.wishlist()
    const mainImgEl = document.querySelector('[data-product-main-image="true"]')
    if (mainImgEl && productImage) {
      const rect = mainImgEl.getBoundingClientRect()
      triggerFlight({
        sourceRect: rect,
        imageUrl: productImage,
        productId,
        title: productTitle,
        target: 'wishlist',
        sourceElement: mainImgEl,
        objectFit: 'contain',
      })
    }

    setIsLoading(true)

    try {
      await addToWishlist({
        product_id: productId,
        product_handle: productHandle,
        title: productTitle,
        price: price,
        image: productImage
      })
      setIsInWishlist(true)
      toast.success('Added to wishlist', {
        description: `${productTitle.length > 28 ? productTitle.slice(0, 28) + '...' : productTitle} saved`,
        action: {
          label: 'View Wishlist',
          onClick: () => { window.location.href = '/wishlist' },
        },
      })

      window.dispatchEvent(new Event('wishlistUpdated'))
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error updating wishlist:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to update wishlist'
      toast.error(errorMessage)
    } finally {
      wishlistBusyRef.current = false
      setIsLoading(false)
    }
  }

  const confirmRemoveFromWishlist = async () => {
    if (!productId || wishlistBusyRef.current) return

    wishlistBusyRef.current = true
    setIsLoading(true)
    try {
      await removeFromWishlist(productId)
      setIsInWishlist(false)
      setConfirmWishlistRemoveOpen(false)
      sound.tap()
      toast.success('Removed from wishlist', {
        description: `${productTitle.length > 28 ? productTitle.slice(0, 28) + '...' : productTitle} removed`,
        action: {
          label: 'View Wishlist',
          onClick: () => { window.location.href = '/wishlist' },
        },
      })
      window.dispatchEvent(new Event('wishlistUpdated'))
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error removing from wishlist:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to remove from wishlist'
      toast.error(errorMessage)
    } finally {
      wishlistBusyRef.current = false
      setIsLoading(false)
    }
  }

  const handleDoubleTapWishlistRef = useRef<() => void>(() => {})
  handleDoubleTapWishlistRef.current = () => {
    if (!isInWishlist) {
      void handleWishlist()
    } else {
      sound.wishlist()
    }
  }

  useEffect(() => {
    const onDoubleTapLike = () => {
      handleDoubleTapWishlistRef.current()
    }
    window.addEventListener('productDoubleTapWishlist', onDoubleTapLike)
    return () => window.removeEventListener('productDoubleTapWishlist', onDoubleTapLike)
  }, [])

  const handleMobileBack = () => {
    if (window.history.length > 1) {
      router.back()
      return
    }
    router.push('/products')
  }

  return (
    <div className="contents lg:block lg:space-y-6">
      {/* Title & Badges */}
      <div className="order-1 lg:order-none space-y-2 sm:space-y-2.5">
        {/* Desktop-only Badges / Tags (hidden completely on mobile) */}
        {tags && tags.length > 0 && (
          <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {tags.map((tag, index) => (
              <span
                key={index}
                className="type-body-12 px-2.5 sm:px-3 py-0.5 sm:py-1 bg-[#27272a] text-[#f5f5f5] rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Product Title (+ mobile-only back arrow icon beside title) */}
        <div className="flex items-start gap-1.5 sm:block">
          <button
            type="button"
            onClick={handleMobileBack}
            aria-label="Go back"
            className="sm:hidden inline-flex size-8 -ml-1.5 mt-0.5 items-center justify-center rounded-full text-neutral-700 hover:bg-[#f5f3f0] hover:text-neutral-950 active:scale-95 transition-[transform,background-color,color] duration-150 cursor-pointer touch-manipulation shrink-0"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-5" strokeWidth={2} />
          </button>

          <h1 className="type-title text-2xl sm:text-[30px] text-foreground tracking-tight leading-snug sm:leading-[1.20]">
            {productTitle}
          </h1>
        </div>
      </div>

      <div className="order-3 lg:order-none space-y-6">
      {/* Mobile-only Rearranged Info, Price & Quantity */}
      <div className="sm:hidden">
        <div className="flex items-start justify-between gap-3">
          {/* Left: Brand -> Category -> Quantity Stepper */}
          <div className="type-small-body-14 flex flex-col items-start gap-2 min-w-0">
            {brand && (
              <span className="text-black">
                <span className="font-medium">Brand:</span> {brand.name}
              </span>
            )}
            {category && (
              <span className="text-black">
                <span className="font-medium">Category:</span> {category.name}
              </span>
            )}
            <div className="pt-1">
              <QuantityStepperButton
                value={quantity}
                min={1}
                max={99}
                onChange={handleQuantityChange}
                disabled={isLoading || !activeIsAvailable}
              />
            </div>
          </div>

          {/* Right: Price -> Off badge beside Actual Price -> Rating Stars */}
          <div className="flex flex-col items-end text-right shrink-0 gap-2.5">
            <span className="type-title text-[30px] font-medium leading-none text-foreground tabular-nums tracking-tight">
              <TextMorph>₹{activePrice.toLocaleString('en-IN')}</TextMorph>
            </span>

            {((activeCompareAtPrice && activeCompareAtPrice > activePrice) || !activeIsAvailable) && (
              <div className="flex items-center justify-end gap-2.5 flex-wrap">
                {!activeIsAvailable && (
                  <span className="type-body-12 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-[6px] font-medium">
                    Out of Stock
                  </span>
                )}
                {activeCompareAtPrice && activeCompareAtPrice > activePrice && (
                  <span className="type-large-body leading-none text-neutral-400 tabular-nums relative inline-block after:content-[''] after:pointer-events-none after:absolute after:-inset-x-0.5 after:top-1/2 after:h-[1.5px] after:-translate-y-1/2 after:bg-neutral-400">
                    <TextMorph>₹{activeCompareAtPrice.toLocaleString('en-IN')}</TextMorph>
                  </span>
                )}
              </div>
            )}

            {averageRating > 0 && (
              <div className="flex items-center justify-end gap-1.5 pt-0.5">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <HugeiconsIcon
                      icon={StarIcon}
                      key={i}
                      size={18}
                      className={`${i < Math.floor(averageRating)
                        ? 'fill-[#f5b400] text-[#f5b400]'
                        : 'text-gray-300'
                        }`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-black">
                  <TextMorph>{averageRating.toFixed(1)}</TextMorph>
                </span>
                <span className="text-sm text-gray-600">
                  (<TextMorph>{totalReviews || 0}</TextMorph>)
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Brand, Category, Ratings & Chat with Expert (unchanged) */}
      <div className="hidden sm:flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
        <div className="type-small-body-14 flex flex-wrap items-center gap-2 sm:gap-4">
          {brand && (
            <span className="text-black">
              <span className="font-medium">Brand:</span> {brand.name}
            </span>
          )}
          {category && (
            <span className="text-black">
              <span className="font-medium">Category:</span> {category.name}
            </span>
          )}
        </div>
        {averageRating > 0 && (
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <HugeiconsIcon icon={StarIcon}
                  key={i}
                  size={14}
                  className={`${i < Math.floor(averageRating)
                    ? 'fill-[#f5b400] text-[#f5b400]'
                    : 'text-gray-300'
                    }`}
                />
              ))}
            </div>
            <span className="text-xs sm:text-sm font-medium text-black">
              <TextMorph>{averageRating.toFixed(1)}</TextMorph>
            </span>
            <span className="text-xs sm:text-sm text-gray-600">
              (<TextMorph>{totalReviews || 0}</TextMorph>)
            </span>
          </div>
        )}
      </div>

      {/* Desktop Price, Stock Status and Share (unchanged) */}
      <div className="hidden sm:flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <div className="flex items-baseline gap-2 sm:gap-2.5">
            <span className="type-title text-2xl sm:text-[30px] leading-none text-foreground tabular-nums tracking-tight">
              <TextMorph>₹{activePrice.toLocaleString('en-IN')}</TextMorph>
            </span>
            {activeCompareAtPrice && activeCompareAtPrice > activePrice && (
              <span className="type-large-body leading-none text-neutral-400 tabular-nums relative inline-block after:content-[''] after:pointer-events-none after:absolute after:-inset-x-0.5 after:top-1/2 after:h-[1.5px] after:-translate-y-1/2 after:bg-neutral-400">
                <TextMorph>₹{activeCompareAtPrice.toLocaleString('en-IN')}</TextMorph>
              </span>
            )}
          </div>
          {activeCompareAtPrice && activeCompareAtPrice > activePrice && (
            <span className="type-body-12 text-white px-2.5 py-1 bg-black rounded-lg tabular-nums">
              <TextMorph>₹{saveAmount.toLocaleString('en-IN')}</TextMorph> Off!
            </span>
          )}
          {!activeIsAvailable && (
            <span className="type-body-12 px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded-[6px] font-medium">
              Out of Stock
            </span>
          )}
        </div>

        <ShareProductDialog
          productTitle={productTitle}
          productImage={productImage}
          productUrl={productUrl}
        />
      </div>

      {/* Variant Selector (only rendered when multiple named variants exist) */}
      {selectableVariants.length > 1 && (
        <div className="space-y-2">
          <span className="type-small-body-14 font-medium text-neutral-700 block">
            Select Option
          </span>
          <div className="flex flex-wrap gap-2">
            {selectableVariants.map((variant) => {
              const isSelected = variant.gid === activeVariantId
              const isVariantOut = variant.inventory?.isAvailable === false
              return (
                <button
                  key={variant.gid}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.gid)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs sm:text-sm font-medium border transition-all cursor-pointer ${isSelected
                    ? 'bg-[#27272a] text-[#f5f5f5] border-[#27272a]'
                    : 'bg-white text-neutral-800 border-neutral-200 hover:border-neutral-400'
                    } ${isVariantOut ? 'opacity-60' : ''}`}
                >
                  {variant.title}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Quantity, Share (mobile), Swipe to Add to Cart & Wishlist */}
      <div className="flex gap-2 sm:gap-3 items-center">
        {/* Mobile-only Share Icon Button (first on left, no animation, no text) */}
        <div className="sm:hidden shrink-0">
          <ShareProductDialog
            productTitle={productTitle}
            productImage={productImage}
            productUrl={productUrl}
            iconOnly
          />
        </div>

        <div className="hidden sm:block shrink-0">
          <QuantityStepperButton
            value={quantity}
            min={1}
            max={99}
            onChange={handleQuantityChange}
            disabled={isLoading || !activeIsAvailable}
          />
        </div>

        {/* Out-of-Stock / Swipe Button / Go to Cart Button */}
        {!activeIsAvailable ? (
          <Button
            type="button"
            disabled
            className="flex-1 h-11 rounded-[10px] bg-neutral-200 text-neutral-600 text-sm font-medium cursor-not-allowed"
          >
            Out of Stock
          </Button>
        ) : !isInCart ? (
          <SwipeButton
            text="Swipe to Add to Cart"
            onSwipeComplete={handleAddToCart}
            disabled={isLoading}
            className="flex-1 h-11"
          />
        ) : (
          <Button
            onClick={handleGoToCart}
            className="flex-1 h-11 rounded-[10px] bg-[#27272a] hover:bg-[#3f3f46] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-xs"
          >
            <span>Go to cart</span>
            <span className="size-5 rounded-full bg-white text-black text-xs font-medium flex items-center justify-center tabular-nums">
              <TextMorph>{cartItemQuantity || quantity}</TextMorph>
            </span>
          </Button>
        )}

        {/* Wishlist Button */}
        <AppTooltip
          content={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          side="top"
        >
          <Button
            variant="outline"
            size="icon"
            onClick={handleWishlist}
            disabled={isLoading}
            className={`size-11 shrink-0 rounded-[10px] border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed ${isInWishlist ? 'text-black shadow-xs' : 'text-neutral-700'
              }`}
            aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <HugeiconsIcon icon={FavouriteIcon} className={`size-5 ${isInWishlist ? 'fill-[#e11d48] text-[#e11d48]' : ''}`} />
          </Button>
        </AppTooltip>
      </div>

      {/* Features Icons */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 py-2 sm:py-4">
        <div className="text-center space-y-1 sm:space-y-2">
          <div className="flex justify-center">
            <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
            </svg>
          </div>
          <div className="text-xs font-medium">FREE SHIPPING</div>
        </div>

        <div className="text-center space-y-1 sm:space-y-2">
          <div className="flex justify-center">
            <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </div>
          <div className="text-xs font-medium">FREE RETURNS</div>
        </div>

        <div className="text-center space-y-1 sm:space-y-2">
          <div className="flex justify-center">
            <svg className="w-6 h-6 sm:w-8 sm:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div className="text-xs font-medium">2 YEAR WARRANTY</div>
        </div>
      </div>

      {/* Accordions */}
      <Accordion type="single" collapsible className="w-full">
        {deliveryInfo && (
          <AccordionItem value="delivery">
            <AccordionTrigger className="text-left font-medium hover:no-underline cursor-pointer">
              Delivery Information
            </AccordionTrigger>
            <AccordionContent>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{deliveryInfo}</p>
            </AccordionContent>
          </AccordionItem>
        )}

        {supportInfo && (
          <AccordionItem value="support">
            <AccordionTrigger className="text-left font-medium hover:no-underline cursor-pointer">
              Support Information
            </AccordionTrigger>
            <AccordionContent>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{supportInfo}</p>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
      </div>

      {/* Confirmation Dialog for Wishlist Removal */}
      <AlertDialog
        open={confirmWishlistRemoveOpen}
        onOpenChange={(open) => {
          if (!open) setConfirmWishlistRemoveOpen(false)
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left">Remove from wishlist?</AlertDialogTitle>
            <AlertDialogDescription className="text-left">
              Do you want to remove{' '}
              <span className="font-medium">
                {productTitle.length > 40
                  ? `${productTitle.substring(0, 40)}...`
                  : productTitle}
              </span>{' '}
              from wishlist?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
            <AlertDialogCancel
              onClick={() => setConfirmWishlistRemoveOpen(false)}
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
                  void confirmRemoveFromWishlist()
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

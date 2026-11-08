'use client'

import { useState, useEffect } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  FavouriteIcon,
  StarIcon,
} from '@hugeicons/core-free-icons'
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
import { HobChatDialog } from '@/components/chat/hob-chat-dialog'
// Hugeicons used
import { addToCart, getCartItems, updateCartItemQuantity } from '@/lib/supabase/cart'
import { addToWishlist, removeFromWishlist, isInWishlist as checkIsInWishlist } from '@/lib/supabase/wishlist'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { useWishlistFlight } from '@/components/wishlist/wishlist-flight-provider'
import { AppTooltip } from '@/components/ui/tooltip'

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
  productHandle?: string
  specifications?: Array<{ category?: string; specs: Array<{ label: string; value: string }> }>
  features?: Array<{ title: string; description: string }>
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
  productHandle,
  specifications,
  features,
}: ProductActionsProps) {
  const { triggerFlight } = useWishlistFlight()
  const [quantity, setQuantity] = useState(1)
  const [isInCart, setIsInCart] = useState(false)
  const [cartItemQuantity, setCartItemQuantity] = useState<number>(0)
  const [isInWishlist, setIsInWishlist] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isHobOpen, setIsHobOpen] = useState(false)

  // Check wishlist and cart status on mount & updates
  useEffect(() => {
    const checkStatus = async () => {
      if (!productId) return
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()

        if (user) {
          const inWishlist = await checkIsInWishlist(productId)
          setIsInWishlist(inWishlist)

          const items = await getCartItems()
          const found = items.find((i) => i.product_id === productId)
          if (found) {
            setIsInCart(true)
            setCartItemQuantity(found.quantity)
            setQuantity(found.quantity)
          } else {
            setIsInCart(false)
            setCartItemQuantity(0)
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
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkStatus()
    })

    return () => {
      window.removeEventListener('cartUpdated', handleUpdate)
      window.removeEventListener('wishlistUpdated', handleUpdate)
      subscription.unsubscribe()
    }
  }, [productId])

  const saveAmount = compareAtPrice && compareAtPrice > price ? compareAtPrice - price : 0

  const handleQuantityChange = async (newVal: number) => {
    setQuantity(newVal)

    // If product is already in the cart, instantly update Supabase & dispatch cart update
    if (isInCart && productId) {
      setCartItemQuantity(newVal)
      try {
        await updateCartItemQuantity(productId, newVal)
        window.dispatchEvent(new Event('cartUpdated'))
      } catch (error) {
        if (process.env.NODE_ENV === 'development') console.error('Error updating cart quantity:', error)
        toast.error('Failed to update cart quantity')
      }
    }
  }

  const handleAddToCart = async () => {
    if (!productId || !variantId) {
      toast.error('Product information missing')
      return
    }

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      toast.error('Please sign in', {
        description: 'You need to be logged in to add items to cart',
        action: {
          label: 'Sign In',
          onClick: () => window.dispatchEvent(new Event('openSignIn')),
        },
      })
      return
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
      })
    }
    
    setIsLoading(true)
    
    try {
      await addToCart({
        product_id: productId,
        variant_id: variantId,
        title: productTitle,
        price: price,
        compare_at_price: compareAtPrice,
        image: productImage,
        quantity: quantity,
        brand: brand?.name || ''
      })
      
      const newQty = (cartItemQuantity > 0 ? cartItemQuantity + quantity : quantity)
      setCartItemQuantity(newQty)
      setQuantity(newQty)
      setIsInCart(true)
      window.dispatchEvent(new Event('cartUpdated'))
      toast.success('Added to cart', {
        description: `${productTitle.length > 28 ? productTitle.slice(0, 28) + '...' : productTitle} added`,
        action: {
          label: 'View Cart',
          onClick: () => { window.location.href = '/cart' },
        },
      })
    } catch (error) {
      console.error('Error adding to cart:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to add to cart'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoToCart = () => {
    window.location.href = '/cart'
  }

  const handleWishlist = async () => {
    if (!productId || !productHandle) return

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      toast.error('Please sign in', {
        description: 'You need to be logged in to add items to your wishlist',
        action: {
          label: 'Sign In',
          onClick: () => window.dispatchEvent(new Event('openSignIn')),
        },
      })
      return
    }

    if (!isInWishlist) {
      const mainImgEl = document.querySelector('[data-product-main-image="true"]')
      if (mainImgEl && productImage) {
        const rect = mainImgEl.getBoundingClientRect()
        triggerFlight({
          sourceRect: rect,
          imageUrl: productImage,
          productId,
          title: productTitle,
          target: 'wishlist',
        })
      }
    }
    
    setIsLoading(true)
    
    try {
      if (isInWishlist) {
        await removeFromWishlist(productId)
        setIsInWishlist(false)
        toast.success('Removed from wishlist', {
          description: `${productTitle.length > 28 ? productTitle.slice(0, 28) + '...' : productTitle} removed`,
          action: {
            label: 'View Wishlist',
            onClick: () => { window.location.href = '/wishlist' },
          },
        })
      } else {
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
      }
      
      window.dispatchEvent(new Event('wishlistUpdated'))
    } catch (error) {
      console.error('Error updating wishlist:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to update wishlist'
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Title & Badges */}
      <div className="space-y-2 sm:space-y-2.5">
        {/* Badges / Tags */}
        {tags && tags.length > 0 && (
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {tags.map((tag, index) => (
              <span
                key={index}
                className="type-body-12 px-2.5 sm:px-3 py-0.5 sm:py-1 bg-black text-white rounded-[10px]"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Product Title */}
        <h1 className="type-title text-2xl sm:text-[30px] text-foreground tracking-tight leading-snug sm:leading-[1.20]">
          {productTitle}
        </h1>
      </div>

      {/* Brand, Category, Ratings & Chat with Expert */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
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
          {averageRating > 0 && (
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <HugeiconsIcon icon={StarIcon}
                    key={i}
                    size={14}
                    className={`${
                      i < Math.floor(averageRating)
                        ? 'fill-black text-black'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs sm:text-sm font-medium text-black">
                {averageRating.toFixed(1)}
              </span>
              <span className="text-xs sm:text-sm text-gray-600">
                ({totalReviews || 0})
              </span>
            </div>
          )}
        </div>

        {/* Right-aligned Chat with Expert trigger */}
        <AppTooltip content="Chat with Hob - Appliance Expert" side="top">
          <button
            type="button"
            onClick={() => setIsHobOpen(true)}
            className="ml-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors cursor-pointer"
            aria-label="Chat with expert Hob about this product"
          >
          
            <span>Chat with Expert</span>
          </button>
        </AppTooltip>
      </div>

      {/* Price and Share */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <span className="type-title text-foreground tabular-nums tracking-tight">
            ₹{price.toLocaleString('en-IN')}
          </span>
          {compareAtPrice && compareAtPrice > price && (
            <>
              <span className="type-large-body text-gray-400 line-through tabular-nums">
                ₹{compareAtPrice.toLocaleString('en-IN')}
              </span>
              <span className="type-body-12 text-white px-2.5 py-1 bg-black rounded-[6px] tabular-nums">
                Save ₹{saveAmount.toLocaleString('en-IN')}
              </span>
            </>
          )}
        </div>
        
        <ShareProductDialog
          productTitle={productTitle}
          productImage={productImage}
          productUrl={productUrl}
        />
      </div>

      {/* Quantity, Swipe to Add to Cart & Wishlist */}
      <div className="flex gap-2.5 sm:gap-3 items-center">
        {/* Quantity Stepper */}
        <QuantityStepperButton
          value={quantity}
          min={1}
          max={99}
          onChange={handleQuantityChange}
          disabled={isLoading}
        />

        {/* Swipe Button / Go to Cart Button */}
        {!isInCart ? (
          <SwipeButton
            text="Swipe to Add to Cart"
            onSwipeComplete={handleAddToCart}
            disabled={isLoading}
            className="flex-1 h-11"
          />
        ) : (
          <Button
            onClick={handleGoToCart}
            className="flex-1 h-11 rounded-[10px] bg-neutral-900 hover:bg-black text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-xs"
          >
            <span>Go to cart</span>
            <span className="size-5 rounded-full bg-white text-black text-xs font-medium flex items-center justify-center tabular-nums">
              {cartItemQuantity || quantity}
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
            className={`size-11 shrink-0 rounded-[10px] border border-neutral-200 bg-white hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed ${
              isInWishlist ? 'text-black shadow-xs' : 'text-neutral-700'
            }`}
            aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <HugeiconsIcon icon={FavouriteIcon} className={`size-5 ${isInWishlist ? 'fill-current text-rose-500' : ''}`} />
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
            <AccordionTrigger className="text-left font-medium">
              Delivery Information
            </AccordionTrigger>
            <AccordionContent>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{deliveryInfo}</p>
            </AccordionContent>
          </AccordionItem>
        )}

        {supportInfo && (
          <AccordionItem value="support">
            <AccordionTrigger className="text-left font-medium">
              Support Information
            </AccordionTrigger>
            <AccordionContent>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{supportInfo}</p>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>

      {/* Hob Home Appliances Expert Chatbot */}
      <HobChatDialog
        open={isHobOpen}
        onOpenChange={setIsHobOpen}
        product={{
          title: productTitle,
          productImage,
          productUrl,
          price,
          compareAtPrice,
          brand: brand?.name,
          category: category?.name,
          deliveryInfo,
          supportInfo,
          specifications,
          features,
        }}
      />
    </div>
  )
}

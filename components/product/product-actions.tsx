'use client'

import { useState, useEffect } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  MinusSignIcon,
  PlusSignIcon,
  FavouriteIcon,
  ShoppingCart01Icon,
  Tick01Icon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { ShareProductDialog } from './share-product-dialog'
// Hugeicons used
import { addToCart } from '@/lib/supabase/cart'
import { addToWishlist, removeFromWishlist, isInWishlist as checkIsInWishlist } from '@/lib/supabase/wishlist'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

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
}: ProductActionsProps) {
  const [quantity, setQuantity] = useState(1)
  const [isInCart, setIsInCart] = useState(false)
  const [isInWishlist, setIsInWishlist] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  // Check wishlist status on mount
  useEffect(() => {
    const checkWishlist = async () => {
      if (!productId) return
      const inWishlist = await checkIsInWishlist(productId)
      setIsInWishlist(inWishlist)
    }
    checkWishlist()
  }, [productId])

  const saveAmount = compareAtPrice && compareAtPrice > price ? compareAtPrice - price : 0

  const handleAddToCart = async () => {
    if (!productId || !variantId) {
      toast.error('Product information missing')
      return
    }
    
    setIsLoading(true)
    
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        toast.error('Please sign in', {
          description: 'You need to be logged in to add items to cart'
        })
        setIsLoading(false)
        return
      }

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
      
      window.dispatchEvent(new Event('cartUpdated'))
      setIsInCart(true)
      toast.success('Added to cart')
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
    
    setIsLoading(true)
    
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        toast.error('Please sign in', {
          description: 'You need to be logged in to manage wishlist'
        })
        setIsLoading(false)
        return
      }

      if (isInWishlist) {
        await removeFromWishlist(productId)
        setIsInWishlist(false)
        toast.success('Removed from wishlist')
      } else {
        await addToWishlist({
          product_id: productId,
          product_handle: productHandle,
          title: productTitle,
          price: price,
          image: productImage
        })
        setIsInWishlist(true)
        toast.success('Added to wishlist')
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
      {/* Title — stacks above tags on mobile, side-by-side on sm+ */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
        <h1 className="type-title text-foreground mb-1 sm:mb-2 flex-1">{productTitle}</h1>
        
        {/* Tags */}
        {tags && tags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {tags.map((tag, index) => (
              <span
                key={index}
                className="type-body-12 px-2 sm:px-3 py-0.5 sm:py-1 bg-black text-white"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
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
            <a
            href="#"
            className="text-blue-600 hover:text-blue-700 font-medium text-xs sm:text-sm"
            >
                Chat with Expert
            </a>

        </div>
      </div>

      {/* Price and Share */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <span className="type-title text-foreground">
            ₹{price.toLocaleString('en-IN')}
          </span>
          {compareAtPrice && compareAtPrice > price && (
            <>
              <span className="type-large-body text-gray-400 line-through">
                ₹{compareAtPrice.toLocaleString('en-IN')}
              </span>
              <span className="type-body-12 text-white px-2.5 py-1 bg-black rounded-md">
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

      {/* Quantity and Add to Cart */}
      <div className="flex gap-3 sm:gap-4">
        {/* Quantity Selector */}
        <div className="flex items-center border border-gray-300 overflow-hidden rounded-md">
          <button
            onClick={() => setQuantity(Math.max(1, quantity - 1))}
            className="px-3 sm:px-4 py-2 sm:py-3 hover:bg-gray-100 transition-colors"
            disabled={quantity <= 1}
          >
            <HugeiconsIcon icon={MinusSignIcon} className="h-3 w-3 sm:h-4 sm:w-4" />
          </button>
          <div className="w-px h-6 bg-gray-300" />
          <input
            type="number"
            inputMode="numeric"
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-12 sm:w-16 text-center py-2 sm:py-3 focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            min="1"
          />
          <div className="w-px h-6 bg-gray-300" />
          <button
            onClick={() => setQuantity(quantity + 1)}
            className="px-3 sm:px-4 py-2 sm:py-3 hover:bg-gray-100 transition-colors"
          >
            <HugeiconsIcon icon={PlusSignIcon} className="h-3 w-3 sm:h-4 sm:w-4" />
          </button>
        </div>

        {/* Add to Cart / Go to Cart Button */}
        {!isInCart ? (
          <Button
            onClick={handleAddToCart}
            disabled={isLoading}
            className="flex-1 bg-black hover:bg-gray-800 text-white py-4 sm:py-6 text-sm sm:text-base font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <HugeiconsIcon icon={ShoppingCart01Icon} className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
            {isLoading ? 'ADDING...' : 'ADD TO CART'}
          </Button>
        ) : (
          <Button
            onClick={handleGoToCart}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-4 sm:py-6 text-sm sm:text-base font-medium"
          >
            <HugeiconsIcon icon={Tick01Icon} className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
            GO TO CART
          </Button>
        )}

        {/* Wishlist Button */}
        <Button
          variant="outline"
          size="icon"
          onClick={handleWishlist}
          disabled={isLoading}
          className={`w-5 h-5 py-4 sm:py-6 px-5 sm:px-6 disabled:opacity-50 disabled:cursor-not-allowed ${
            isInWishlist ? 'text-black-500 shadow-md' : ''
          }`}
        >
          <HugeiconsIcon icon={FavouriteIcon} className={`h-5 w-5 sm:h-6 sm:w-6 ${isInWishlist ? 'fill-current' : ''}`} />
        </Button>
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
    </div>
  )
}

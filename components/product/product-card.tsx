'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, ShoppingCart, Star } from 'lucide-react'
import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Product } from '@/types/product'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { addToWishlist, removeFromWishlist, isInWishlist as checkIsInWishlist } from '@/lib/supabase/wishlist'
import { addToCart } from '@/lib/supabase/cart'
import { createClient } from '@/lib/supabase/client'

interface ProductCardProps {
  product: Product
  onAddToCart?: (productId: string) => void
  onToggleWishlist?: (productId: string) => void
  isInWishlist?: boolean
}

export default function ProductCard({ 
  product, 
  onAddToCart,
  onToggleWishlist,
  isInWishlist = false 
}: ProductCardProps) {
  const pathname = usePathname()
  const [isWishlisted, setIsWishlisted] = useState(isInWishlist)
  const [imageLoading, setImageLoading] = useState(true)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)

  // Sync with prop changes
  useEffect(() => {
    setIsWishlisted(isInWishlist)
  }, [isInWishlist])

  // Load wishlist state from Supabase on mount
  useEffect(() => {
    const checkWishlistStatus = async () => {
      if (!onToggleWishlist) {
        const inWishlist = await checkIsInWishlist(product._id)
        setIsWishlisted(inWishlist)
      }
    }
    checkWishlistStatus()
  }, [onToggleWishlist, product._id, isInWishlist])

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
    
    // Check if user is logged in
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      if (process.env.NODE_ENV === 'development') console.error('❌ Auth error:', authError)
      toast.error('Authentication error', {
        description: authError.message
      })
      return
    }
    
    if (!user) {
      toast.error('Please sign in', {
        description: 'You need to be logged in to add items to wishlist'
      })
      return
    }
    
    if (onToggleWishlist) {
      // If callback provided, use it (for wishlist page)
      onToggleWishlist(product._id)
    } else {
      // Otherwise, manage Supabase directly (for product listing)
      if (isWishlisted) {
        // Show confirmation dialog before removing
        setConfirmDialogOpen(true)
      } else {
        // Add to wishlist directly
        try {
          await addToWishlist({
            product_id: product._id,
            product_handle: product.slug.current,
            title: product.title,
            price: firstVariant?.price || store.priceRange.minVariantPrice,
            image: store.previewImageUrl
          })
          setIsWishlisted(true)
          
          // Dispatch event to update navbar badge
          window.dispatchEvent(new Event('wishlistUpdated'))
          
          toast.success('Added to wishlist')
        } catch (error) {
          if (process.env.NODE_ENV === 'development') console.error('❌ Error updating wishlist:', error)
          const errorMessage = error instanceof Error ? error.message : 'Unknown error'
          toast.error('Failed to add to wishlist', {
            description: errorMessage
          })
        }
      }
    }
  }

  const confirmRemoveFromWishlist = async () => {
    try {
      await removeFromWishlist(product._id)
      setIsWishlisted(false)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('wishlistUpdated'))
      
      const truncatedTitle = product.title.length > 40 
        ? product.title.substring(0, 40) + '...' 
        : product.title
      
      toast.success('Removed from wishlist', {
        description: `${truncatedTitle} removed from wishlist`,
      })
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error removing from wishlist:', error)
      toast.error('Failed to remove from wishlist')
    } finally {
      setConfirmDialogOpen(false)
    }
  }

  const cancelRemoveFromWishlist = () => {
    setConfirmDialogOpen(false)
    // Keep isWishlisted as true - don't change it
  }

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault()
    
    // Check if user is logged in
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError) {
      if (process.env.NODE_ENV === 'development') console.error('❌ Auth error:', authError)
      toast.error('Authentication error', {
        description: authError.message
      })
      return
    }
    
    if (!user) {
      toast.error('Please sign in', {
        description: 'You need to be logged in to add items to cart'
      })
      return
    }
    
    try {
      const variantId = firstVariant?.gid || store.variants?.[0]?.store?.gid || ''
      
      if (!variantId) {
        toast.error('Product variant not found')
        return
      }
      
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
      
      toast.success('Added to cart')
      
      onAddToCart?.(product._id)
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('❌ Error adding to cart:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      toast.error('Failed to add to cart', {
        description: errorMessage
      })
    }
  }

  const handleProductClick = () => {
    // Store the current pathname as referrer
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('product-referrer', pathname)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      
      className="group relative"
    >
      <Link href={`/products/${product.slug.current}`} onClick={handleProductClick}>
        <div className="relative bg-white overflow-hidden shadow-[0_10px_50px_0_rgba(0,0,0,0.1)] transition-all duration-300">
          {/* Image Container */}
          <div className="relative aspect-square bg-gray-100 overflow-hidden">
            {/* Discount Badge */}
            {discountPercentage > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-3 left-3 z-10"
              >
                <Badge className="bg-black px-2 py-1 ">
                  {saveAmount > 0 && (
                    <p className="text-xs text-white font-medium">
                      Save ₹{saveAmount.toLocaleString('en-IN')}
                    </p>
                  )}
                </Badge>
              </motion.div>
            )}

            {/* Out of Stock Badge */}
            {!isAvailable && (
              <div className="absolute top-3 left-3 z-10">
                <Badge variant="destructive" className="font-semibold px-2 py-1 text-xs">
                  Out of Stock
                </Badge>
              </div>
            )}

            {/* Wishlist Button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={handleWishlistClick}
              className={`absolute top-3 right-3 z-10 bg-white p-2 shadow-md hover:shadow-lg transition-all ${
                isWishlisted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
              aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
              title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Heart
                size={18}
                className={`transition-colors ${
                  isWishlisted ? 'fill-black text-black' : 'text-gray-600'
                }`}
              />
            </motion.button>

            {/* Product Image */}
            <div className="relative w-full h-full">
              {imageLoading && (
                <div className="absolute inset-0 bg-gray-200 animate-pulse" />
              )}
              <Image
                src={store.previewImageUrl || '/placeholder.png'}
                alt={product.title}
                fill
                className={`object-cover transition-all duration-500 group-hover:scale-110 ${
                  imageLoading ? 'opacity-0' : 'opacity-100'
                }`}
                onLoad={() => setImageLoading(false)}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
            </div>

          </div>

          {/* Product Info */}
          <div className="p-4 space-y-2">
            {/* Brand and Category */}
            {(product.brand?.name || product.category?.name) && (
              <p className="text-xs  text-gray-500 font-medium tracking-wide">
                {product.brand?.name}{product.brand?.name && product.category?.name ? ' ' : ''}{product.category?.name}
              </p>
            )}

            {/* Title */}
            <h3 className="font-semibold text-sm text-black line-clamp-2 min-h-[2.5rem]">
              {product.title}
            </h3>

            {/* Ratings */}
            {product.averageRating > 0 && (
              <div className="flex items-center gap-1">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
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
                <span className="text-xs text-gray-600">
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
                    className="text-xs bg-black text-white px-2 py-0.5"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Pricing */}
            <div className="pt-0 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-black">
                    ₹{price.toLocaleString('en-IN')}
                  </span>
                  {compareAtPrice && compareAtPrice > price && (
                    <span className="text-sm text-gray-400 line-through">
                      ₹{compareAtPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
                {/* Add to Cart Icon Button */}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleAddToCart}
                  disabled={!isAvailable}
                  className="bg-black p-2 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                  aria-label={`Add ${product.title} to cart`}
                  title="Add to cart"
                >
                  <ShoppingCart size={16} className="text-white" />
                </motion.button>
              </div>
              <p className="text-xs text-gray-500">*Incl. of all taxes</p>
            </div>
          </div>
        </div>
      </Link>

      {/* Confirmation Dialog for Removal */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={(open) => {
        if (!open) cancelRemoveFromWishlist()
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from wishlist?</AlertDialogTitle>
            <AlertDialogDescription>
              Do you want to remove{' '}
              <span className="font-semibold">
                {product.title.length > 40
                  ? product.title.substring(0, 40) + '...'
                  : product.title}
              </span>
              {' '}from wishlist?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelRemoveFromWishlist}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoveFromWishlist}
              className="bg-red-600 hover:bg-red-700"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  )
}

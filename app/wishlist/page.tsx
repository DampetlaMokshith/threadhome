'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import { Product } from '@/types/product'
import { HugeiconsIcon } from '@hugeicons/react'
import { FavouriteIcon } from '@hugeicons/core-free-icons'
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
import { getWishlistItems, removeFromWishlist } from '@/lib/supabase/wishlist'
import { createClient } from '@/lib/supabase/client'
import { fetchSanity } from '@/sanity/lib/fetch'

export default function WishlistPage() {
  const [wishlistItems, setWishlistItems] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [productToRemove, setProductToRemove] = useState<Product | null>(null)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    // Check authentication and load wishlist from Supabase
    const loadWishlist = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsAuthenticated(false)
          setIsLoading(false)
          return
        }
        
        setIsAuthenticated(true)
        
        // Get wishlist items from Supabase
        const items = await getWishlistItems()
        
        // Fetch full product data from Sanity for each wishlist item
        if (items.length > 0) {
          const productIds = items.map(item => item.product_id)
          const query = `*[_type == "productContent" && _id in $productIds] {
            _id,
            "title": coalesce(customTitle, shopifyProduct->store.title),
            slug,
            shopifyProduct->{
              store {
                id,
                gid,
                title,
                status,
                vendor,
                previewImageUrl,
                priceRange {
                  minVariantPrice,
                  maxVariantPrice
                },
                variants[0...1]->{
                  store {
                    id,
                    gid,
                    title,
                    price,
                    compareAtPrice,
                    inventory {
                      isAvailable
                    }
                  }
                }
              }
            },
            brand->{
              _id,
              name,
              slug
            },
            category->{
              _id,
              name
            },
            averageRating,
            totalReviews
          }`
          
          const products = await fetchSanity<Product[]>(query, { productIds })
          setWishlistItems(products)
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') console.error('Error loading wishlist:', error)
        toast.error('Failed to load wishlist')
      } finally {
        setIsLoading(false)
      }
    }

    loadWishlist()
    
    // Listen for wishlist updates
    const handleWishlistUpdate = () => {
      loadWishlist()
    }
    
    window.addEventListener('wishlistUpdated', handleWishlistUpdate)
    
    return () => {
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate)
    }
  }, [])

  const handleRemoveFromWishlist = (productId: string) => {
    const product = wishlistItems.find(item => item._id === productId)
    if (product) {
      setProductToRemove(product)
      setConfirmDialogOpen(true)
    }
  }

  const confirmRemove = async () => {
    if (!productToRemove) return

    try {
      await removeFromWishlist(productToRemove._id)
      
      const updatedWishlist = wishlistItems.filter(item => item._id !== productToRemove._id)
      setWishlistItems(updatedWishlist)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('wishlistUpdated'))
      
      // Show success toast with truncated title
      const truncatedTitle = productToRemove.title.length > 30 
        ? productToRemove.title.substring(0, 30) + '...' 
        : productToRemove.title
      
      toast.success('Removed from wishlist', {
        description: `${truncatedTitle} is removed from wishlist successfully`,
      })
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error removing from wishlist:', error)
      toast.error('Failed to remove from wishlist')
    } finally {
      setConfirmDialogOpen(false)
      setProductToRemove(null)
    }
  }

  
  const handleAddToCart = (_productId: string) => {
    // Cart functionality is handled by ProductCard component
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 w-1/4 mb-8"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-96 bg-gray-200"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <motion.main 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-8 sm:pt-10 pb-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="mb-8"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">

                <h1 className="type-h2 text-foreground">My Wishlist</h1>
              </div>
              <p className="type-small-body-14 text-gray-600">
                {wishlistItems.length} {wishlistItems.length === 1 ? 'item' : 'items'} saved
              </p>
            </div>
          </motion.div>

          {/* Wishlist Items */}
          {!isAuthenticated ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="text-center py-22"
            >
              <HugeiconsIcon icon={FavouriteIcon} className="h-24 w-24 mx-auto text-gray-300 mb-4" />
              <h2 className="type-title text-foreground mb-2">
                Please sign in to view your wishlist
              </h2>
              <p className="text-gray-600 mb-6">
                Sign in to save your favorite products
              </p>
            </motion.div>
          ) : wishlistItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="text-center py-22"
            >
              <HugeiconsIcon icon={FavouriteIcon} className="h-24 w-24 mx-auto text-gray-300 mb-4" />
              <h2 className="type-title text-foreground mb-2">
                Your wishlist is empty
              </h2>
              <motion.a
                href="/products"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="inline-block bg-black text-white px-8 py-3 font-medium hover:bg-gray-800 transition-colors"
              >
                Browse Products
              </motion.a>
            </motion.div>
          ) : (
            <motion.div 
              layout
              className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"
            >
              <AnimatePresence mode="popLayout">
                {wishlistItems.map((product, index) => (
                  <motion.div
                    key={product._id}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <ProductCard
                      product={product}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={handleRemoveFromWishlist}
                      isInWishlist={true}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </div>
      </motion.main>

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left">Remove from wishlist?</AlertDialogTitle>
            <AlertDialogDescription className="text-left">
              Do you want to remove{' '}
              <span className="font-medium">
                {productToRemove && (
                  productToRemove.title.length > 40
                    ? productToRemove.title.substring(0, 40) + '...'
                    : productToRemove.title
                )}
              </span>
              {' '}from wishlist?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setProductToRemove(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemove}
              className="bg-red-600 hover:bg-red-700"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Footer />
    </div>
  )
}

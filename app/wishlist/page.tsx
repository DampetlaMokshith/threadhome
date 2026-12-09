'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import ProductCard from '@/components/product/product-card'
import { Product } from '@/types/product'
import { TextMorph } from '@/components/ui/text-morph'
import { HugeiconsIcon } from '@hugeicons/react'
import { FavouriteIcon, Delete02Icon } from '@hugeicons/core-free-icons'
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
import { getWishlistItems, removeFromWishlist, addToWishlist } from '@/lib/supabase/wishlist'
import { getLoginUrl } from '@/lib/auth-redirect'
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
          setWishlistItems([])
          setIsLoading(false)
          return
        }

        setIsAuthenticated(true)
        const items = await getWishlistItems()
        const productIds = items.map(item => item.product_id)
        
        // Fetch full product data from Sanity for each wishlist item
        if (productIds.length > 0) {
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
          setWishlistItems(products || [])
        } else {
          setWishlistItems([])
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

    // Listen for auth state changes to reload wishlist only on actual sign-in/out
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        loadWishlist()
      }
    })
    
    return () => {
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate)
      subscription.unsubscribe()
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

    const backupProduct = { ...productToRemove }
    try {
      if (isAuthenticated) {
        await removeFromWishlist(productToRemove._id)
      }
      
      const updatedWishlist = wishlistItems.filter(item => item._id !== productToRemove._id)
      setWishlistItems(updatedWishlist)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('wishlistUpdated'))
      
      // Show success toast with truncated title
      const truncatedTitle = productToRemove.title.length > 28 
        ? productToRemove.title.substring(0, 28) + '...' 
        : productToRemove.title
      
      toast.success('Removed from wishlist', {
        description: `${truncatedTitle} is removed`,
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              if (isAuthenticated) {
                await addToWishlist({
                  product_id: backupProduct._id,
                  product_handle: backupProduct.slug.current,
                  title: backupProduct.title,
                  price: backupProduct.shopifyProduct?.store?.priceRange?.minVariantPrice || 0,
                  image: backupProduct.shopifyProduct?.store?.previewImageUrl || '',
                })
              }
              window.dispatchEvent(new Event('wishlistUpdated'))
              // reload wishlist
              const items = await getWishlistItems()
              const productIds = items.map(item => item.product_id)
              if (productIds.length > 0) {
                const query = `*[_type == "productContent" && _id in $productIds] {
                  _id,
                  "title": coalesce(customTitle, shopifyProduct->store.title),
                  slug,
                  shopifyProduct->{
                    store {
                      title,
                      vendor,
                      priceRange { minVariantPrice, maxVariantPrice },
                      previewImageUrl,
                      variants[]->{ store { id, title, price, isAvailable } }
                    }
                  },
                  brand->{ _id, name, slug },
                  category->{ _id, name },
                  averageRating,
                  totalReviews
                }`
                const products = await fetchSanity<Product[]>(query, { productIds })
                setWishlistItems(products || [])
              } else {
                setWishlistItems([])
              }
              toast.success('Restored to wishlist')
            } catch {
              toast.error('Failed to restore to wishlist')
            }
          },
        },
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
              <div className="h-8 bg-gray-200 rounded-[10px] w-1/4 mb-8"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-96 bg-gray-200 rounded-[10px]"></div>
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
                <TextMorph>{wishlistItems.length}</TextMorph> {wishlistItems.length === 1 ? 'item' : 'items'} saved
              </p>
            </div>
          </motion.div>

          {/* Wishlist Items */}
          {!isAuthenticated && wishlistItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="text-center py-20 bg-neutral-50/50 rounded-2xl border border-gray-100 max-w-lg mx-auto"
            >
              <HugeiconsIcon icon={FavouriteIcon} className="h-20 w-20 mx-auto text-gray-300 mb-4" />
              <h2 className="type-title text-foreground font-medium mb-2">
                Please sign in to view your wishlist
              </h2>
              <p className="text-gray-600 text-sm mb-6 max-w-sm mx-auto">
                Sign in to save and sync your favorite products across all devices.
              </p>
              <Button
                asChild
                className="rounded-xl bg-black text-white hover:bg-neutral-800 px-6 py-2.5 font-medium cursor-pointer transition-all active:scale-[0.99]"
              >
                <Link href={getLoginUrl('/wishlist')}>Login</Link>
              </Button>
            </motion.div>
          ) : wishlistItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="text-center py-20 bg-neutral-50/50 rounded-2xl border border-gray-100 max-w-lg mx-auto"
            >
              <HugeiconsIcon icon={FavouriteIcon} className="h-20 w-20 mx-auto text-gray-300 mb-4" />
              <h2 className="type-title text-foreground font-medium mb-2">
                Your wishlist is empty
              </h2>
              <p className="text-gray-600 text-sm mb-6 max-w-sm mx-auto">
                Explore our catalog to find quality appliances and add them to your wishlist.
              </p>
              <Link href="/products">
                <Button className="rounded-xl bg-black text-white hover:bg-neutral-800 px-6 py-2.5 font-medium cursor-pointer transition-all active:scale-[0.99]">
                  Browse Products
                </Button>
              </Link>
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
      <AlertDialog open={confirmDialogOpen} onOpenChange={(open) => {
        setConfirmDialogOpen(open)
        if (!open) setProductToRemove(null)
      }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left font-medium tracking-tight text-neutral-900">Remove from wishlist?</AlertDialogTitle>
            <AlertDialogDescription className="text-left text-sm text-neutral-500">
              Do you want to remove{' '}
              <span className="font-medium text-neutral-800">
                {productToRemove && (
                  productToRemove.title.length > 40
                    ? productToRemove.title.substring(0, 40) + '...'
                    : productToRemove.title
                )}
              </span>
              {' '}from wishlist?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
            <AlertDialogCancel 
              onClick={() => {
                setConfirmDialogOpen(false)
                setProductToRemove(null)
              }}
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
                  confirmRemove()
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
      <Footer />
    </div>
  )
}

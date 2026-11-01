'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Image from 'next/image'
import { Minus, Plus, Trash2, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import { OrderSuccessDialog } from '@/components/cart/order-success-dialog'
import Link from 'next/link'
import { toast } from 'sonner'
import { getCartItems, updateCartItemQuantity, removeFromCart } from '@/lib/supabase/cart'
import { createClient } from '@/lib/supabase/client'

interface CartItem {
  _id: string
  id?: string
  product_id?: string
  variant_id?: string
  title: string
  price: number
  compareAtPrice: number | null
  compare_at_price?: number | null
  image: string
  quantity: number
  brand?: string
}

function CheckoutSuccessHandler({
  setShowSuccessDialog,
}: {
  setShowSuccessDialog: (value: boolean) => void
}) {
  const searchParams = useSearchParams()
  const router = useRouter()

  useEffect(() => {
    const fromCheckout = searchParams.get('from')
    if (fromCheckout === 'checkout') {
      const timeoutId = setTimeout(() => {
        setShowSuccessDialog(true)
        router.replace('/cart', { scroll: false })
      }, 500)

      return () => clearTimeout(timeoutId)
    }
  }, [searchParams, router, setShowSuccessDialog])

  return null
}

export default function CartPage() {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [itemToRemove, setItemToRemove] = useState<CartItem | null>(null)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)

  useEffect(() => {
    // Check authentication and load cart from Supabase
    const loadCart = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsAuthenticated(false)
          setIsLoading(false)
          return
        }
        
        setIsAuthenticated(true)
        
        // Get cart items from Supabase
        const items = await getCartItems()
        
        // Transform to match CartItem interface
        const transformedItems: CartItem[] = items.map(item => ({
          _id: item.product_id,
          id: item.id,
          product_id: item.product_id,
          variant_id: item.variant_id,
          title: item.title,
          price: item.price,
          compareAtPrice: item.compare_at_price,
          compare_at_price: item.compare_at_price,
          image: item.image,
          quantity: item.quantity,
          brand: item.brand
        }))
        
        setCartItems(transformedItems)
      } catch (error) {
        if (process.env.NODE_ENV === 'development') console.error('Error loading cart:', error)
        toast.error('Failed to load cart')
      } finally {
        setIsLoading(false)
      }
    }

    loadCart()
    
    // Listen for cart updates
    const handleCartUpdate = () => {
      loadCart()
    }
    
    window.addEventListener('cartUpdated', handleCartUpdate)
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate)
    }
  }, [])

  const updateQuantity = async (productId: string, newQuantity: number) => {
    if (newQuantity < 1) return

    try {
      await updateCartItemQuantity(productId, newQuantity)
      
      const updatedCart = cartItems.map(item =>
        item._id === productId ? { ...item, quantity: newQuantity } : item
      )
      setCartItems(updatedCart)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('cartUpdated'))
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error updating quantity:', error)
      toast.error('Failed to update quantity')
    }
  }

  const removeItem = (productId: string) => {
    const item = cartItems.find(i => i._id === productId)
    if (item) {
      setItemToRemove(item)
      setConfirmDialogOpen(true)
    }
  }

  const confirmRemove = async () => {
    if (!itemToRemove) return

    try {
      await removeFromCart(itemToRemove._id)
      
      const updatedCart = cartItems.filter(item => item._id !== itemToRemove._id)
      setCartItems(updatedCart)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('cartUpdated'))
      
      const truncatedTitle = itemToRemove.title.length > 40
        ? itemToRemove.title.substring(0, 40) + '...'
        : itemToRemove.title
      
      toast.success('Removed from cart', {
        description: `${truncatedTitle} removed from cart`,
      })
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error removing from cart:', error)
      toast.error('Failed to remove from cart')
    } finally {
      setConfirmDialogOpen(false)
      setItemToRemove(null)
    }
  }

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      toast.error('Your cart is empty')
      return
    }

    setIsCheckingOut(true)

    try {
      // Cart items already have variant_id from database, just extract numeric ID
      const cartLineItems = cartItems.map((item) => {
        // Extract numeric ID from GID (gid://shopify/ProductVariant/51767506141478 -> 51767506141478)
        const variantId = item.variant_id?.split('/').pop() || ''
        
        if (!variantId) {
          throw new Error(`Could not find variant for ${item.title}`)
        }
        
        return `${variantId}:${item.quantity}`
      })
      
      // Build Shopify cart URL: https://STORE.myshopify.com/cart/VARIANT_ID:QUANTITY,VARIANT_ID:QUANTITY
      const shopifyDomain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || 'threadhome-2.myshopify.com'
      const checkoutUrl = `https://${shopifyDomain}/cart/${cartLineItems.join(',')}`
      
      // Redirect to Shopify checkout
      window.location.href = checkoutUrl
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Checkout error:', error)
      toast.error('Failed to proceed to checkout', {
        description: error instanceof Error ? error.message : 'Please try again',
      })
      setIsCheckingOut(false)
    }
  }

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200  w-1/4 mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-32 bg-gray-200 "></div>
                  ))}
                </div>
                <div className="h-96 bg-gray-200 "></div>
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
      <Suspense fallback={null}>
        <CheckoutSuccessHandler setShowSuccessDialog={setShowSuccessDialog} />
      </Suspense>
      
      <motion.main 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-[140px] pb-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-4xl font-semibold tracking-tight text-black">Shopping Cart</h1>
              <p className="text-gray-600">
                {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>

          {!isAuthenticated ? (
            /* Not Authenticated State */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-16"
            >
              <div className="mb-6">
                <svg className="mx-auto h-24 w-24 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Please sign in to view your cart
              </h2>
              <p className="text-gray-600 mb-6">
                Sign in to manage your shopping cart
              </p>
            </motion.div>
          ) : cartItems.length === 0 ? (
            /* Empty Cart State */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-16"
            >
              <div className="mb-6">
                <svg className="mx-auto h-24 w-24 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Your cart is empty
              </h2>
              <p className="text-gray-600 mb-6">
                Add products to your cart to see them here
              </p>
              <Link href="/products">
                <Button className="bg-black text-white hover:bg-gray-800">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Continue Shopping
                </Button>
              </Link>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Side - Cart Items (Scrollable) */}
              <div className="lg:col-span-2 mb-32 lg:mb-0">
                <ScrollArea className="h-auto lg:h-[calc(100vh-12rem)] lg:pr-4">
                  <div className="space-y-4">
                    {cartItems.map((item, index) => (
                      <motion.div
                        key={item._id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.05 }}
                        className="bg-white border border-gray-200 p-4 flex gap-4"
                      >
                        {/* Product Image */}
                        <div className="relative w-24 h-24 flex-shrink-0 bg-gray-100 ">
                          <Image
                            src={item.image || '/placeholder.png'}
                            alt={item.title}
                            fill
                            className="object-cover "
                          />
                        </div>

                        {/* Product Details */}
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="type-link text-foreground line-clamp-2 mb-1">
                              {item.title}
                            </h3>
                            {item.brand && (
                              <p className="type-body-12 text-gray-500 uppercase tracking-wide">
                                {item.brand}
                              </p>
                            )}
                          </div>

                          {/* Quantity Controls */}
                          <div className="flex items-center gap-2 mt-2">
                            <div className="flex items-center border border-gray-300 ">
                              <button
                                onClick={() => updateQuantity(item._id, item.quantity - 1)}
                                className="px-2 py-1 hover:bg-gray-100 transition-colors"
                                disabled={item.quantity <= 1}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-3 py-1 text-sm font-medium min-w-[2rem] text-center border-l border-r border-gray-300">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item._id, item.quantity + 1)}
                                className="px-2 py-1 hover:bg-gray-100 transition-colors "
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Price and Remove */}
                        <div className="flex flex-col items-end justify-between">
                          <div className="text-right">
                            <p className="type-large-body text-foreground">
                              ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                            </p>
                            {item.compareAtPrice && item.compareAtPrice > item.price && (
                              <p className="type-small-body-14 text-gray-400 line-through">
                                ₹{(item.compareAtPrice * item.quantity).toLocaleString('en-IN')}
                              </p>
                            )}
                            <p className="type-body-12-400 text-gray-500 mt-1">*Incl. of all taxes</p>
                          </div>

                          <button
                            onClick={() => removeItem(item._id)}
                            className="text-red-600 hover:text-red-700 flex items-center gap-1 text-sm"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </button>
                        </div>
                      </motion.div>
                    ))}

                    {/* Continue Shopping Button */}
                    <Link href="/products">
                      <Button variant="outline" className="w-full mt-4">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Continue Shopping
                      </Button>
                    </Link>
                  </div>
                </ScrollArea>
              </div>

              {/* Right Side - Order Summary (Desktop: Sticky, Mobile: Fixed Bottom) */}
              <div className="lg:col-span-1 hidden lg:block">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                  className="bg-white border border-gray-200 p-6 sticky top-24"
                >
                  <h2 className="type-title text-foreground mb-6">Order Summary</h2>

                  {/* Product Overview */}
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 mb-3">Products</h3>
                    <div className="space-y-2">
                      {cartItems.map((item) => (
                        <div key={item._id} className="flex justify-between text-sm">
                          <span className="text-gray-600 flex-1 truncate pr-2">
                            {item.title} × {item.quantity}
                          </span>
                          <span className="font-medium text-black">
                            ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator className="my-4" />

                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-gray-600">
                      <span>Subtotal ({cartItems.length} items)</span>
                      <span className="font-semibold text-black">₹{subtotal.toLocaleString('en-IN')}</span>
                    </div>

                    <div className="flex justify-between text-gray-600">
                      <span>Shipping Estimate</span>
                      <span className="font-semibold text-green-600">Free</span>
                    </div>

                    <Separator />

                    <div className="flex justify-between text-lg font-semibold text-black">
                      <span>Total</span>
                      <div className="text-right">
                        <div>₹{subtotal.toLocaleString('en-IN')}</div>
                        <div className="text-xs font-normal text-gray-500">Including VAT</div>
                      </div>
                    </div>
                  </div>

                  {/* Checkout Button */}
                  <Button 
                    onClick={handleCheckout}
                    disabled={isCheckingOut}
                    className="w-full bg-black text-white hover:bg-gray-800 py-6 text-base font-semibold"
                  >
                    {isCheckingOut ? 'PROCESSING...' : 'PROCEED TO CHECKOUT'}
                    <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Button>

                  <div className="mt-4 text-xs text-center text-gray-500 px-2">
                    <p className="mb-2">You will be redirected to Shopify to complete your purchase securely.</p>
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-2 text-sm text-gray-500">
                    <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    Secure Encrypted Checkout
                  </div>
                </motion.div>
              </div>

              {/* Mobile Fixed Bottom Order Summary */}
              <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-200 z-50 shadow-lg">
                {/* Collapsed Header */}
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                >
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold text-black">Order Summary</h2>
                    <button className="p-1">
                      {isSummaryExpanded ? (
                        <ChevronDown className="h-5 w-5 text-black" />
                      ) : (
                        <ChevronUp className="h-5 w-5 text-black" />
                      )}
                    </button>
                  </div>
                  
                  {/* Checkout Button Always Visible */}
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation()
                      handleCheckout()
                    }}
                    disabled={isCheckingOut}
                    className="w-full bg-black text-white hover:bg-gray-800 py-6 text-base font-semibold"
                  >
                    {isCheckingOut ? 'PROCESSING...' : 'PROCEED TO CHECKOUT'}
                    <svg className="ml-2 h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Button>
                </div>

                {/* Expandable Details */}
                <AnimatePresence>
                  {isSummaryExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 max-h-[60vh] overflow-y-auto">
                        {/* Product Overview */}
                        <div className="mb-4">
                          <h3 className="text-sm font-semibold text-gray-700 mb-3">Products</h3>
                          <div className="space-y-2">
                            {cartItems.map((item) => (
                              <div key={item._id} className="flex justify-between text-sm">
                                <span className="text-gray-600 flex-1 truncate pr-2">
                                  {item.title} × {item.quantity}
                                </span>
                                <span className="font-medium text-black">
                                  ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <Separator className="my-4" />

                        <div className="space-y-3">
                          <div className="flex justify-between text-gray-600">
                            <span>Subtotal ({cartItems.length} items)</span>
                            <span className="font-semibold text-black">₹{subtotal.toLocaleString('en-IN')}</span>
                          </div>

                          <div className="flex justify-between text-gray-600">
                            <span>Shipping Estimate</span>
                            <span className="font-semibold text-green-600">Free</span>
                          </div>

                          <Separator />

                          <div className="flex justify-between text-lg font-semibold text-black">
                            <span>Total</span>
                            <div className="text-right">
                              <div>₹{subtotal.toLocaleString('en-IN')}</div>
                              <div className="text-xs font-normal text-gray-500">Including VAT</div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 text-xs text-center text-gray-500 px-2">
                          <p className="mb-2">You will be redirected to Shopify to complete your purchase securely.</p>
                        </div>

                        <div className="mt-3 flex items-center justify-center gap-2 text-sm text-gray-500">
                          <svg className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                          </svg>
                          Secure Encrypted Checkout
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </motion.main>

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setConfirmDialogOpen(false)
          setItemToRemove(null)
        }
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove from cart?</AlertDialogTitle>
            <AlertDialogDescription>
              Do you want to remove{' '}
              <span className="font-semibold">
                {itemToRemove && (
                  itemToRemove.title.length > 40
                    ? itemToRemove.title.substring(0, 40) + '...'
                    : itemToRemove.title
                )}
              </span>
              {' '}from cart?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setConfirmDialogOpen(false)
              setItemToRemove(null)
            }}>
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

      {/* Order Success Dialog */}
      <OrderSuccessDialog 
        open={showSuccessDialog} 
        onOpenChange={setShowSuccessDialog} 
      />
      <Footer />
    </div>
  )
}

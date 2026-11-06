'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Delete02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  ShoppingBag01Icon,
  ShoppingBasketSecure01Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { QuantityStepperButton } from '@/components/ui/quantity-stepper-button'
import { TextMorph } from '@/components/ui/text-morph'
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
import { getGuestCart, removeGuestCartItem } from '@/lib/guest-cart'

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
      // Clear cart in backend & update navbar count
      fetch('/api/cart/clear', { method: 'POST' })
        .then(() => {
          window.dispatchEvent(new Event('cartUpdated'))
        })
        .catch(() => {})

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
    // Check authentication and load cart from Supabase or guest storage
    const loadCart = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsAuthenticated(false)
          const guestItems = getGuestCart()
          const transformedItems: CartItem[] = guestItems.map(item => ({
            _id: item.productId,
            id: item.productId,
            product_id: item.productId,
            variant_id: item.variantId,
            title: item.title,
            price: item.price,
            compareAtPrice: item.compareAtPrice,
            compare_at_price: item.compareAtPrice,
            image: item.image,
            quantity: item.quantity,
            brand: item.brand
          }))
          setCartItems(transformedItems)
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

    // Listen for auth state changes to reload cart seamlessly
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      loadCart()
    })
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate)
      subscription.unsubscribe()
    }
  }, [])

  const updateQuantity = async (productId: string, newQuantity: number) => {
    if (newQuantity < 1) return

    // Optimistic UI update for instant feedback
    const previousCart = cartItems
    const updatedCart = cartItems.map(item =>
      item._id === productId ? { ...item, quantity: newQuantity } : item
    )
    setCartItems(updatedCart)

    try {
      await updateCartItemQuantity(productId, newQuantity)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('cartUpdated'))
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error updating quantity:', error)
      toast.error('Failed to update quantity')
      setCartItems(previousCart)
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
      if (isAuthenticated) {
        await removeFromCart(itemToRemove._id)
      } else {
        removeGuestCartItem(itemToRemove._id)
      }
      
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
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-9 bg-neutral-100 rounded-[10px] w-48 mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-36 bg-neutral-50 rounded-[10px] border border-neutral-100"></div>
                  ))}
                </div>
                <div className="h-96 bg-neutral-50 rounded-[10px] border border-neutral-100"></div>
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
      
      <main className="pt-8 sm:pt-10 pb-12 font-switzer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-neutral-900">
                Shopping Cart
              </h1>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-700 tabular-nums">
                <TextMorph>{cartItems.length}</TextMorph> {cartItems.length === 1 ? 'item' : 'items'}
              </span>
            </div>
          </div>

          {!isAuthenticated && cartItems.length === 0 ? (
            /* Not Authenticated State */
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-neutral-200/80 bg-neutral-50/40 p-8 sm:p-12 text-center max-w-lg mx-auto my-12"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100">
                <HugeiconsIcon icon={ShoppingBag01Icon} className="h-8 w-8 text-neutral-400" />
              </div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-neutral-900 mb-2">
                Please sign in to view your cart
              </h2>
              <p className="text-sm text-neutral-500 mb-6 max-w-sm mx-auto">
                Sign in to manage your shopping cart and complete your purchases.
              </p>
              <Button 
                onClick={() => window.dispatchEvent(new Event('openSignIn'))}
                className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-6 py-2.5 font-medium active:scale-[0.99] transition-all cursor-pointer"
              >
                Sign In
              </Button>
            </motion.div>
          ) : cartItems.length === 0 ? (
            /* Empty Cart State */
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-neutral-200/80 bg-neutral-50/40 p-8 sm:p-12 text-center max-w-lg mx-auto my-12"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100">
                <HugeiconsIcon icon={ShoppingBag01Icon} className="h-8 w-8 text-neutral-400" />
              </div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-neutral-900 mb-2">
                Your cart is empty
              </h2>
              <p className="text-sm text-neutral-500 mb-6 max-w-sm mx-auto">
                Looks like you haven&apos;t added any products to your cart yet.
              </p>
              <Link href="/products">
                <Button className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-6 py-2.5 font-medium active:scale-[0.99] transition-all">
                  <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-4 w-4" />
                  Explore Products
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
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: index * 0.04 }}
                        className="rounded-[24px] border border-neutral-200/80 bg-white p-4 sm:p-5 shadow-xs hover:border-neutral-300 transition-all duration-150 flex flex-col sm:flex-row gap-4 sm:gap-5"
                      >
                        {/* Product Image */}
                        <Link
                          href={item.product_id ? `/products/${item.product_id}` : '#'}
                          className="relative w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 bg-neutral-100 rounded-[10px] overflow-hidden border border-neutral-200/60 block"
                        >
                          <Image
                            src={item.image || '/placeholder.png'}
                            alt={item.title}
                            fill
                            sizes="(max-width: 640px) 96px, 112px"
                            className="object-cover"
                          />
                        </Link>

                        {/* Product Details & Stepper */}
                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div>
                            <Link
                              href={item.product_id ? `/products/${item.product_id}` : '#'}
                              className="block"
                            >
                              <h3 className="text-base sm:text-lg font-medium text-neutral-900 line-clamp-2 leading-snug tracking-tight mb-1">
                                {item.title}
                              </h3>
                            </Link>
                            {item.brand && (
                              <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                                {item.brand}
                              </p>
                            )}
                          </div>

                          {/* Quantity Controls */}
                          <div className="flex items-center gap-3 mt-3">
                            <QuantityStepperButton
                              value={item.quantity}
                              min={1}
                              max={99}
                              size="sm"
                              onChange={(newQty) => updateQuantity(item._id, newQty)}
                            />
                          </div>
                        </div>

                        {/* Price and Remove */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100">
                          <div className="text-left sm:text-right">
                            <p className="text-lg sm:text-xl font-medium text-neutral-900 tracking-tight tabular-nums">
                              <TextMorph>₹{(item.price * item.quantity).toLocaleString('en-IN')}</TextMorph>
                            </p>
                            {item.compareAtPrice && item.compareAtPrice > item.price && (
                              <p className="text-xs sm:text-sm text-neutral-400 line-through tabular-nums font-normal">
                                <TextMorph>₹{(item.compareAtPrice * item.quantity).toLocaleString('en-IN')}</TextMorph>
                              </p>
                            )}
                            <p className="text-[11px] text-neutral-500 font-normal mt-0.5">*Incl. of all taxes</p>
                          </div>

                          <button
                            onClick={() => removeItem(item._id)}
                            className="text-neutral-400 hover:text-red-600 flex items-center gap-1.5 text-xs font-medium rounded-lg px-2 py-1.5 -mr-1 hover:bg-red-50/80 active:scale-95 transition-all duration-150"
                            aria-label="Remove item"
                          >
                            <HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </motion.div>
                    ))}

                    {/* Continue Shopping Button */}
                    <Link href="/products" className="block pt-2">
                      <Button 
                        variant="outline" 
                        className="w-full rounded-xl py-5 text-sm font-medium border-neutral-200 text-neutral-800 hover:bg-neutral-50 hover:text-neutral-900 active:scale-[0.99] transition-all"
                      >
                        <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-4 w-4" />
                        Continue Shopping
                      </Button>
                    </Link>
                  </div>
                </ScrollArea>
              </div>

              {/* Right Side - Order Summary (Desktop) */}
              <div className="lg:col-span-1 hidden lg:block">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.15 }}
                  className="rounded-[24px] border border-neutral-200/80 bg-white p-6 shadow-xs sticky top-24"
                >
                  <h2 className="text-xl font-medium tracking-tight text-neutral-900 mb-5">
                    Order Summary
                  </h2>

                  {/* Product Overview */}
                  <div className="mb-5">
                    <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">
                      Products
                    </h3>
                    <ScrollArea className="max-h-56 pr-2">
                    <div className="space-y-3 divide-y divide-neutral-100">
                      {cartItems.map((item) => (
                        <div key={item._id} className="pt-2.5 first:pt-0 flex items-center gap-3">
                          <div className="relative size-11 rounded-lg bg-neutral-100 overflow-hidden border border-neutral-200/60 shrink-0">
                            <Image
                              src={item.image || '/placeholder.png'}
                              alt={item.title}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-neutral-800 leading-snug truncate">
                              {item.title}
                            </p>
                            <div className="flex items-center justify-between mt-1 text-xs text-neutral-500">
                              <span className="tabular-nums">
                                × {item.quantity} 
                              </span>
                              <span className="text-sm font-medium text-neutral-900 tabular-nums">
                                <TextMorph>₹{(item.price * item.quantity).toLocaleString('en-IN')}</TextMorph>
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    </ScrollArea>
                  </div>

                  <Separator className="my-4 bg-neutral-100" />

                  <div className="space-y-3.5 mb-6">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-600">
                        Subtotal (<TextMorph>{cartItems.length}</TextMorph> {cartItems.length === 1 ? 'item' : 'items'})
                      </span>
                      <span className="text-base font-medium text-neutral-900 tabular-nums">
                        <TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph>
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-600">Shipping Estimate</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700">
                        Free
                      </span>
                    </div>

                    <Separator className="my-3 bg-neutral-100" />

                    <div className="flex items-baseline justify-between pt-1">
                      <span className="text-base font-medium text-neutral-900">Total</span>
                      <div className="text-right">
                        <div className="text-2xl font-medium tracking-tight text-neutral-900 tabular-nums">
                          <TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph>
                        </div>
                        <div className="text-xs font-normal text-neutral-500 mt-0.5">
                          Including VAT
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Checkout Button */}
                  <Button 
                    onClick={handleCheckout}
                    disabled={isCheckingOut}
                    className="w-full rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 py-6 text-sm font-medium tracking-wide uppercase shadow-sm hover:shadow active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isCheckingOut ? 'PROCESSING...' : 'PROCEED TO CHECKOUT'}</span>
                    <HugeiconsIcon icon={ArrowRight01Icon} className="h-4 w-4 translate-x-[0.5px]" />
                  </Button>

                  <div className="mt-3 text-xs text-center text-neutral-500 px-2 leading-relaxed">
                    You will be redirected to Shopify to complete your purchase securely.
                  </div>

                  <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-neutral-50 py-2.5 px-3 border border-neutral-200/60 text-xs font-medium text-neutral-600">
                    <HugeiconsIcon icon={ShoppingBasketSecure01Icon} className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Secure Encrypted Checkout</span>
                  </div>
                </motion.div>
              </div>

              {/* Mobile Fixed Bottom Order Summary */}
              <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200 z-50 rounded-t-2xl shadow-xl">
                {/* Collapsed Header */}
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => setIsSummaryExpanded(!isSummaryExpanded)}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-base font-medium text-neutral-900">Order Summary</h2>
                      <p className="text-xs text-neutral-500 tabular-nums">
                        <TextMorph>{cartItems.length}</TextMorph> {cartItems.length === 1 ? 'item' : 'items'} • <TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph>
                      </p>
                    </div>
                    <button className="p-1 rounded-md hover:bg-neutral-100 text-neutral-700 transition-colors">
                      {isSummaryExpanded ? (
                        <HugeiconsIcon icon={ChevronDownIcon} className="h-5 w-5" />
                      ) : (
                        <HugeiconsIcon icon={ChevronUpIcon} className="h-5 w-5" />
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
                    className="w-full rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 py-6 text-sm font-medium tracking-wide uppercase shadow-sm active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isCheckingOut ? 'PROCESSING...' : 'PROCEED TO CHECKOUT'}</span>
                    <HugeiconsIcon icon={ArrowRight01Icon} className="h-4 w-4 translate-x-[0.5px]" />
                  </Button>
                </div>

                {/* Expandable Details */}
                <AnimatePresence>
                  {isSummaryExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <ScrollArea className="max-h-[60vh]">
                        <div className="px-4 pb-4">
                        {/* Product Overview */}
                        <div className="mb-4">
                          <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-2.5">Products</h3>
                          <div className="space-y-3 divide-y divide-neutral-100">
                            {cartItems.map((item) => (
                              <div key={item._id} className="pt-2.5 first:pt-0 flex items-center gap-3">
                                <div className="relative size-11 rounded-lg bg-neutral-100 overflow-hidden border border-neutral-200/60 shrink-0">
                                  <Image
                                    src={item.image || '/placeholder.png'}
                                    alt={item.title}
                                    fill
                                    sizes="44px"
                                    className="object-cover"
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm text-neutral-800 leading-snug truncate">
                                    {item.title}
                                  </p>
                                  <div className="flex items-center justify-between mt-1 text-xs text-neutral-500">
                                    <span className="tabular-nums">
                                      × {item.quantity} {item.quantity === 1 ? '(1 item)' : `(${item.quantity} items)`}
                                    </span>
                                    <span className="text-sm font-medium text-neutral-900 tabular-nums">
                                      <TextMorph>₹{(item.price * item.quantity).toLocaleString('en-IN')}</TextMorph>
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <Separator className="my-3 bg-neutral-100" />

                        <div className="space-y-2.5">
                          <div className="flex justify-between text-sm text-neutral-600">
                            <span>Subtotal (<TextMorph>{cartItems.length}</TextMorph> {cartItems.length === 1 ? 'item' : 'items'})</span>
                            <span className="font-medium text-neutral-900 tabular-nums"><TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph></span>
                          </div>

                          <div className="flex justify-between text-sm text-neutral-600">
                            <span>Shipping Estimate</span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700">Free</span>
                          </div>

                          <Separator className="my-2 bg-neutral-100" />

                          <div className="flex justify-between items-baseline pt-1">
                            <span className="text-base font-medium text-neutral-900">Total</span>
                            <div className="text-right">
                              <div className="text-xl font-medium text-neutral-900 tabular-nums"><TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph></div>
                              <div className="text-xs font-normal text-neutral-500">Including VAT</div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 text-xs text-center text-neutral-500 px-2">
                          You will be redirected to Shopify to complete your purchase securely.
                        </div>

                        <div className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-neutral-50 py-2.5 px-3 border border-neutral-200/60 text-xs font-medium text-neutral-600">
                          <HugeiconsIcon icon={ShoppingBasketSecure01Icon} className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span>Secure Encrypted Checkout</span>
                        </div>
                      </div>
                      </ScrollArea>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={confirmDialogOpen} onOpenChange={(open) => {
        if (!open) {
          setConfirmDialogOpen(false)
          setItemToRemove(null)
        }
      }}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left font-medium tracking-tight text-neutral-900">
              Remove from cart?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-left text-sm text-neutral-500">
              Do you want to remove{' '}
              <span className="font-medium text-neutral-800">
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
            <AlertDialogCancel 
              onClick={() => {
                setConfirmDialogOpen(false)
                setItemToRemove(null)
              }}
              className="rounded-xl border-neutral-200 font-medium"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemove}
              className="rounded-xl bg-red-600 hover:bg-red-700 font-medium text-white active:scale-95 transition-all"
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

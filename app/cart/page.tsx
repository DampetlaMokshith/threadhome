'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { DistortionWave } from 'distortion-waves'
import { CheckCircle2Icon } from 'lucide-react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Delete02Icon,
  ArrowLeft01Icon,
  ChevronUpIcon,
  ShoppingBag01Icon,
  CreditCardIcon,
  Cancel01Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { QuantityStepperButton } from '@/components/ui/quantity-stepper-button'
import { TextMorph } from '@/components/ui/text-morph'
import { ScrollArea } from '@/components/ui/scroll-area'
import HoldButton from '@/components/HoldButton'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import {
  AlertDialog,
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
import { getCartItems, updateCartItemQuantity, removeFromCart, addToCart } from '@/lib/supabase/cart'
import { createClient } from '@/lib/supabase/client'
import { getLoginUrl } from '@/lib/auth-redirect'
import { fetchSanity } from '@/sanity/lib/fetch'

interface CartItem {
  _id: string
  id?: string
  product_id?: string
  variant_id?: string
  slug?: string
  isAvailable?: boolean
  title: string
  price: number
  compareAtPrice: number | null
  compare_at_price?: number | null
  image: string
  quantity: number
  brand?: string
}

interface CartSanityProduct {
  _id: string
  isActive?: boolean
  slug?: string
  shopifyProduct?: {
    store?: {
      variants?: Array<{
        store?: {
          gid?: string
          inventory?: {
            isAvailable?: boolean
          }
        }
      }>
    }
  }
}

function CheckoutSuccessHandler({
  setShowSuccessDialog,
}: {
  setShowSuccessDialog: (value: boolean) => void
}) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const handledRef = useRef(false)

  useEffect(() => {
    const fromCheckout = searchParams.get('from')
    if (fromCheckout === 'checkout' && !handledRef.current) {
      handledRef.current = true
      let cancelled = false

      const finalizeCheckoutReturn = async () => {
        try {
          const res = await fetch('/api/cart/clear', { method: 'POST' })
          if (res.ok) {
            window.dispatchEvent(new Event('cartUpdated'))
          }
        } catch {
          // Non-blocking: Shopify webhook also clears cart_items
        }
        if (!cancelled) {
          setShowSuccessDialog(true)
          router.replace('/cart', { scroll: false })
        }
      }

      const timeoutId = window.setTimeout(finalizeCheckoutReturn, 300)
      return () => {
        cancelled = true
        window.clearTimeout(timeoutId)
      }
    }
  }, [searchParams, router, setShowSuccessDialog])

  return null
}

/** Shared checkout HoldButton configured with the liquid wave fill effect. */
function HoldToPayButton({
  disabled,
  onHold,
}: {
  disabled: boolean
  onHold: () => void
}) {
  return (
    <HoldButton
      doneLabel="Paid"
      backgroundColor="#27272a"
      fillColor="#5227ff"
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
      disabled={disabled}
      icon={<HugeiconsIcon icon={CreditCardIcon} className="h-4 w-4" />}
      doneIcon={<HugeiconsIcon icon={CreditCardIcon} className="h-4 w-4" />}
      onHold={onHold}
      onTap={() => {
        toast.info('Press and hold to pay')
      }}
      className="w-full"
    >
      Hold to pay
    </HoldButton>
  )
}

/** Shared item list rendered in both desktop Order Summary and mobile Drawer. */
function OrderSummaryProductList({ items }: { items: CartItem[] }) {
  return (
    <div>
      {items.map((item, idx) => (
        <div key={item.id || `${item._id}-${item.variant_id || idx}`}>
          <div className="py-3 first:pt-0 flex items-start gap-3">
            <div className="relative size-11 xl:size-12 rounded-xl bg-neutral-100 overflow-hidden shrink-0">
              <Image
                src={item.image || '/placeholder.png'}
                alt={item.title}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-medium text-neutral-800 leading-snug break-words">
                {item.title}
              </p>
              <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-neutral-500">
                <span className="tabular-nums font-normal shrink-0">
                  × {item.quantity}
                </span>
                <span className="text-xs sm:text-sm font-medium text-neutral-900 tabular-nums shrink-0 whitespace-nowrap">
                  <TextMorph>₹{(item.price * item.quantity).toLocaleString('en-IN')}</TextMorph>
                </span>
              </div>
            </div>
          </div>
          {idx < items.length - 1 && (
            <div
              aria-hidden="true"
              className="h-px w-full bg-[repeating-linear-gradient(to_right,rgb(229,229,229)_0_4px,transparent_4px_8px)]"
            />
          )}
        </div>
      ))}
    </div>
  )
}

/** Shared Subtotal / Shipping / Total breakdown for Order Summary views. */
function OrderSummaryBreakdown({
  totalItems,
  subtotal,
  totalSize = 'desktop',
}: {
  totalItems: number
  subtotal: number
  totalSize?: 'desktop' | 'mobile'
}) {
  return (
    <div className="space-y-3">
      <div
        aria-hidden="true"
        className="h-px w-full mb-4 bg-[repeating-linear-gradient(to_right,rgb(229,229,229)_0_4px,transparent_4px_8px)]"
      />
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-neutral-600 min-w-0 leading-snug">
          Subtotal (<TextMorph className="align-baseline">{totalItems}</TextMorph>{' '}
          {totalItems === 1 ? 'item' : 'items'})
        </span>
        <span className="text-sm sm:text-base font-medium text-neutral-900 tabular-nums shrink-0 whitespace-nowrap">
          <TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph>
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-neutral-600 min-w-0">Shipping Estimate</span>
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 shrink-0">
          Free
        </span>
      </div>

      <div
        aria-hidden="true"
        className="h-px w-full my-3.5 bg-[repeating-linear-gradient(to_right,rgb(229,229,229)_0_4px,transparent_4px_8px)]"
      />

      <div className="flex items-baseline justify-between gap-3 pt-0.5">
        <span className="text-base font-medium text-neutral-900 shrink-0">Total</span>
        <div className="text-right min-w-0">
          <div
            className={
              totalSize === 'mobile'
                ? 'text-xl font-medium tracking-tight text-neutral-900 tabular-nums whitespace-nowrap'
                : 'text-xl xl:text-2xl font-medium tracking-tight text-neutral-900 tabular-nums whitespace-nowrap'
            }
          >
            <TextMorph>₹{subtotal.toLocaleString('en-IN')}</TextMorph>
          </div>
          <div className="text-xs font-normal text-neutral-500 mt-0.5">
            Including VAT
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CartPage() {
  const router = useRouter()
  const summaryPaySourceRef = useRef<HTMLDivElement>(null)
  const checkoutRedirectTimerRef = useRef<number | null>(null)
  const quantitySeqRef = useRef(0)
  const removingRef = useRef(false)
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [itemToRemove, setItemToRemove] = useState<CartItem | null>(null)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [isCheckingOut, setIsCheckingOut] = useState(false)
  const [isSummaryWaveRevealed, setIsSummaryWaveRevealed] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)

  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setIsCheckingOut(false)
        setIsSummaryWaveRevealed(false)
      }
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => {
      window.removeEventListener('pageshow', handlePageShow)
      if (checkoutRedirectTimerRef.current !== null) {
        window.clearTimeout(checkoutRedirectTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    // Check authentication and load cart from Supabase
    const loadCart = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) {
          setIsAuthenticated(false)
          setCartItems([])
          setIsLoading(false)
          return
        }

        setIsAuthenticated(true)
        
        // Get cart items from Supabase
        const items = await getCartItems()
        const uniqueProductIds = [...new Set(items.map((i) => i.product_id).filter(Boolean))]

        // Resolve canonical slugs & current stock status from Sanity in a single batched query
        const sanityById = new Map<string, CartSanityProduct>()
        if (uniqueProductIds.length > 0) {
          try {
            const sanityProducts = await fetchSanity<CartSanityProduct[]>(
              `*[_type == "productContent" && _id in $productIds]{
                _id,
                isActive,
                "slug": slug.current,
                shopifyProduct->{
                  store {
                    variants[]->{
                      store {
                        gid,
                        inventory {
                          isAvailable
                        }
                      }
                    }
                  }
                }
              }`,
              { productIds: uniqueProductIds }
            )
            for (const p of sanityProducts ?? []) {
              sanityById.set(p._id, p)
            }
          } catch {
            // Non-blocking: cart still renders even if slug/stock lookup fails
          }
        }

        // Transform to match CartItem interface
        const transformedItems: CartItem[] = items.map(item => {
          const sanityDoc = sanityById.get(item.product_id)
          const variants = sanityDoc?.shopifyProduct?.store?.variants ?? []
          const matchedVariant = item.variant_id
            ? variants.find((v) => v?.store?.gid === item.variant_id)?.store
            : variants[0]?.store
          const variantAvailable =
            sanityDoc?.isActive === false
              ? false
              : matchedVariant?.inventory?.isAvailable ?? true

          return {
            _id: item.product_id,
            id: item.id,
            product_id: item.product_id,
            variant_id: item.variant_id,
            slug: sanityDoc?.slug,
            isAvailable: variantAvailable,
            title: item.title,
            price: item.price,
            compareAtPrice: item.compare_at_price,
            compare_at_price: item.compare_at_price,
            image: item.image,
            quantity: item.quantity,
            brand: item.brand
          }
        })
        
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

    // Listen for auth state changes to reload cart only on actual sign-in/out
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        loadCart()
      }
    })
    
    return () => {
      window.removeEventListener('cartUpdated', handleCartUpdate)
      subscription.unsubscribe()
    }
  }, [])

  const matchesCartRow = (item: CartItem, productId: string, variantId?: string) =>
    item._id === productId && (!variantId || item.variant_id === variantId)

  const updateQuantity = async (productId: string, newQuantity: number, variantId?: string) => {
    if (newQuantity < 1) return

    const seq = ++quantitySeqRef.current
    // Optimistic UI update for instant feedback
    const previousCart = cartItems
    const updatedCart = cartItems.map(item =>
      matchesCartRow(item, productId, variantId) ? { ...item, quantity: newQuantity } : item
    )
    setCartItems(updatedCart)

    try {
      await updateCartItemQuantity(productId, newQuantity, variantId)
      if (seq === quantitySeqRef.current) {
        window.dispatchEvent(new Event('cartUpdated'))
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error updating quantity:', error)
      toast.error('Failed to update quantity')
      if (seq === quantitySeqRef.current) {
        setCartItems(previousCart)
      }
    }
  }

  const removeItem = (productId: string, variantId?: string) => {
    const item = cartItems.find(i => matchesCartRow(i, productId, variantId))
    if (item) {
      setItemToRemove(item)
      setConfirmDialogOpen(true)
    }
  }

  const confirmRemove = async () => {
    if (!itemToRemove || removingRef.current) return
    removingRef.current = true

    const backupItem = { ...itemToRemove }
    try {
      if (isAuthenticated) {
        await removeFromCart(itemToRemove._id, itemToRemove.variant_id)
      }
      
      const updatedCart = cartItems.filter(
        item => !matchesCartRow(item, itemToRemove._id, itemToRemove.variant_id)
      )
      setCartItems(updatedCart)
      
      // Dispatch event to update navbar badge
      window.dispatchEvent(new Event('cartUpdated'))
      
      const truncatedTitle = itemToRemove.title.length > 32
        ? itemToRemove.title.substring(0, 32) + '...'
        : itemToRemove.title
      
      toast.success('Removed from cart', {
        description: `${truncatedTitle} removed`,
        action: {
          label: 'Undo',
          onClick: async () => {
            try {
              const prodId = backupItem.product_id || backupItem._id
              if (isAuthenticated && prodId) {
                await addToCart({
                  product_id: prodId,
                  variant_id: backupItem.variant_id || '',
                  title: backupItem.title,
                  price: backupItem.price,
                  compare_at_price: backupItem.compareAtPrice,
                  image: backupItem.image || '',
                  quantity: backupItem.quantity,
                  brand: backupItem.brand || '',
                })
              }
              window.dispatchEvent(new Event('cartUpdated'))
              toast.success('Restored to cart')
            } catch {
              toast.error('Failed to restore item')
            }
          },
        },
      })
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error removing from cart:', error)
      toast.error('Failed to remove from cart')
    } finally {
      removingRef.current = false
      setConfirmDialogOpen(false)
      setItemToRemove(null)
    }
  }

  const handleCheckout = async (playWave = false) => {
    if (cartItems.length === 0) {
      toast.error('Your cart is empty', {
        description: 'Add items to your cart before checking out',
        action: {
          label: 'Browse Products',
          onClick: () => router.push('/products'),
        },
      })
      return
    }

    const unavailableItem = cartItems.find((item) => item.isAvailable === false)
    if (unavailableItem) {
      toast.error('Unavailable item in cart', {
        description: `${unavailableItem.title} is currently out of stock. Please remove it to proceed.`,
      })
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

      if (playWave) {
        setIsSummaryWaveRevealed(true)
        checkoutRedirectTimerRef.current = window.setTimeout(() => {
          window.location.href = checkoutUrl
        }, 1350)
      } else {
        window.location.href = checkoutUrl
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Checkout error:', error)
      toast.error('Failed to proceed to checkout', {
        description: error instanceof Error ? error.message : 'Please try again',
      })
      setIsSummaryWaveRevealed(false)
      setIsCheckingOut(false)
    }
  }

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-9 bg-neutral-100 rounded-[10px] w-48 mb-8"></div>
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] gap-6 xl:gap-8">
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-36 bg-neutral-50 rounded-[10px] border border-neutral-100"></div>
                  ))}
                </div>
                <div className="hidden lg:block h-96 bg-neutral-50 rounded-[10px] border border-neutral-100"></div>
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
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-neutral-900">
                Shopping Cart
              </h1>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-neutral-100 text-neutral-700 tabular-nums shrink-0">
                <TextMorph>{totalItems}</TextMorph>&nbsp;{totalItems === 1 ? 'item' : 'items'}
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
              <Button asChild className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-6 py-2.5 font-medium active:scale-[0.99] transition-all cursor-pointer">
                <Link href={getLoginUrl('/cart')}>Login</Link>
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
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] gap-6 xl:gap-8 items-start">
              {/* Left Side - Cart Items */}
              <div className="min-w-0 mb-28 sm:mb-32 lg:mb-0">
                <div className="lg:overflow-y-auto lg:max-h-[calc(100dvh-11rem)] lg:pr-2">
                  <div className="space-y-4">
                    {cartItems.map((item, index) => {
                      const productHref = item.slug
                        ? `/products/${item.slug}`
                        : item.product_id
                        ? `/products/${item.product_id}`
                        : '#'

                      return (
                      <motion.div
                        key={item.id || `${item._id}-${item.variant_id || index}`}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: index * 0.04 }}
                        className="rounded-[20px] sm:rounded-[24px] bg-white p-3.5 sm:p-5 shadow-xs transition-all duration-150"
                      >
                        {/* Mobile Card Layout (< sm): Compact, neat, ergonomic side-by-side arrangement */}
                        <div className="flex sm:hidden gap-3.5 items-start">
                          {/* Product Image */}
                          <Link
                            href={productHref}
                            className="relative w-24 h-24 flex-shrink-0 bg-neutral-100 rounded-[14px] overflow-hidden block"
                          >
                            <Image
                              src={item.image || '/placeholder.png'}
                              alt={item.title}
                              fill
                              sizes="96px"
                              className="object-cover"
                            />
                          </Link>

                          {/* Product Content Column */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between min-h-[96px]">
                            {/* Title, Brand & Delete */}
                            <div>
                              <div className="flex items-start justify-between gap-1.5">
                                <Link
                                  href={productHref}
                                  className="block flex-1 min-w-0"
                                >
                                  <h3 className="text-[14px] font-medium text-neutral-900 line-clamp-2 leading-[1.3] tracking-tight">
                                    {item.title}
                                  </h3>
                                </Link>
                                <button
                                  onClick={() => removeItem(item._id, item.variant_id)}
                                  className="text-neutral-400 hover:text-red-600 p-1 -mr-1 -mt-0.5 rounded-lg active:scale-90 hover:bg-red-50/80 transition-all duration-150 shrink-0"
                                  aria-label="Remove item"
                                >
                                  <HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />
                                </button>
                              </div>

                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                {item.brand && (
                                  <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                                    {item.brand}
                                  </p>
                                )}
                                {item.isAvailable === false && (
                                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                                    Out of Stock
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Stepper & Price footer row */}
                            <div className="flex items-end justify-between gap-2 mt-2.5 pt-2 border-t border-neutral-100/80">
                              <QuantityStepperButton
                                value={item.quantity}
                                min={1}
                                max={99}
                                size="sm"
                                onChange={(newQty) => updateQuantity(item._id, newQty, item.variant_id)}
                              />

                              <div className="text-right shrink-0">
                                <p className="text-[15px] font-semibold text-neutral-900 tracking-tight tabular-nums leading-none">
                                  <TextMorph>₹{(item.price * item.quantity).toLocaleString('en-IN')}</TextMorph>
                                </p>
                                {item.compareAtPrice && item.compareAtPrice > item.price && (
                                  <p className="text-[11px] text-neutral-400 line-through tabular-nums font-normal mt-0.5">
                                    <TextMorph>₹{(item.compareAtPrice * item.quantity).toLocaleString('en-IN')}</TextMorph>
                                  </p>
                                )}
                                <p className="text-[9px] text-neutral-400 font-normal mt-0.5">*Incl. of all taxes</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Desktop Card Layout (>= sm) */}
                        <div className="hidden sm:flex sm:flex-row gap-5">
                          {/* Product Image */}
                          <Link
                            href={productHref}
                            className="relative w-28 h-28 flex-shrink-0 bg-neutral-100 rounded-[10px] overflow-hidden block"
                          >
                            <Image
                              src={item.image || '/placeholder.png'}
                              alt={item.title}
                              fill
                              sizes="112px"
                              className="object-cover"
                            />
                          </Link>

                          {/* Product Details & Stepper */}
                          <div className="flex-1 flex flex-col justify-between min-w-0">
                            <div>
                              <Link
                                href={productHref}
                                className="block"
                              >
                                <h3 className="text-base sm:text-lg font-medium text-neutral-900 line-clamp-2 leading-snug tracking-tight mb-1">
                                  {item.title}
                                </h3>
                              </Link>
                              <div className="flex items-center gap-2 flex-wrap">
                                {item.brand && (
                                  <p className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                                    {item.brand}
                                  </p>
                                )}
                                {item.isAvailable === false && (
                                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                                    Out of Stock
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Quantity Controls */}
                            <div className="flex items-center gap-3 mt-3">
                              <QuantityStepperButton
                                value={item.quantity}
                                min={1}
                                max={99}
                                size="sm"
                                onChange={(newQty) => updateQuantity(item._id, newQty, item.variant_id)}
                              />
                            </div>
                          </div>

                          {/* Price and Remove */}
                          <div className="flex flex-col items-end justify-between">
                            <div className="text-right">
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
                              onClick={() => removeItem(item._id, item.variant_id)}
                              className="text-neutral-400 hover:text-red-600 flex items-center gap-1.5 text-xs font-medium rounded-lg px-2 py-1.5 -mr-1 hover:bg-red-50/80 active:scale-95 transition-all duration-150"
                              aria-label="Remove item"
                            >
                              <HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                      )
                    })}

                    {/* Continue Shopping Button */}
                    <Link href="/products" className="block pt-2">
                      <Button 
                        variant="outline" 
                        className="w-full rounded-[10px] py-5 text-sm font-medium border-neutral-200 text-neutral-800 hover:bg-neutral-50 hover:text-neutral-900 active:scale-[0.99] transition-all"
                      >
                        <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-4 w-4" />
                        Continue Shopping
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Right Side - Order Summary (Desktop) */}
              <div className="hidden lg:block min-w-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.15 }}
                  className="sticky top-20 xl:top-24"
                >
                  <DistortionWave
                    revealed={isSummaryWaveRevealed}
                    source={summaryPaySourceRef}
                    type="vertical"
                    palette="colorful"
                    cornerRadius={10}
                    className="w-full rounded-[10px] border border-neutral-200/80 bg-white shadow-xs"
                    style={{ borderRadius: 10, overflow: 'hidden' }}
                    revealedContent={
                      <div className="bg-white h-full p-5 xl:p-6 pb-[132px] xl:pb-[138px] flex flex-col justify-between gap-5">
                        <div className="flex flex-col gap-5">
                          <div className="flex items-center gap-3">
                            <div className="size-10 rounded-full bg-emerald-50 border border-emerald-200/70 flex items-center justify-center shrink-0">
                              <CheckCircle2Icon className="size-5 text-emerald-600" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-lg font-medium tracking-tight text-neutral-900">
                                Redirecting to checkout
                              </h3>
                              <span className="block text-sm text-neutral-500">
                                Securing your Shopify order session...
                              </span>
                            </div>
                          </div>

                          <div className="rounded-xl border border-black/[0.06] bg-[#f5f3f0]/55 p-4 flex flex-col gap-2.5">
                            <div className="flex items-center justify-between text-xs text-neutral-600">
                              <span>
                                {totalItems} {totalItems === 1 ? 'item' : 'items'}
                              </span>
                              <span className="font-medium text-emerald-700">Free Shipping</span>
                            </div>
                            <div className="h-px bg-black/[0.06]" />
                            <div className="flex items-baseline justify-between">
                              <span className="text-sm font-medium text-neutral-700">Order Total</span>
                              <span className="text-lg font-medium tracking-tight text-neutral-900 tabular-nums">
                                ₹{subtotal.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        </div>

                        <span className="block text-xs text-center text-neutral-500">
                          Encrypted checkout via Shopify
                        </span>
                      </div>
                    }
                    overlay={
                      <div className="absolute inset-x-5 bottom-5 xl:inset-x-6 xl:bottom-6">
                        <div ref={summaryPaySourceRef}>
                          <HoldToPayButton
                            disabled={isCheckingOut}
                            onHold={() => handleCheckout(true)}
                          />
                        </div>
                        <div className="mt-3 text-xs text-center text-neutral-500 px-2 leading-relaxed">
                          You will be redirected to Shopify to complete your purchase securely.
                        </div>
                      </div>
                    }
                  >
                    <div className="bg-white p-5 xl:p-6 pb-[132px] xl:pb-[138px]">
                      <h2 className="text-lg xl:text-xl font-medium tracking-tight text-neutral-900 mb-4 xl:mb-5">
                        Order Summary
                      </h2>

                      {/* Product Overview */}
                      <div className="mb-4">
                        <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">
                          Products
                        </h3>
                        <ScrollArea className="max-h-[clamp(8.5rem,calc(100dvh-26rem),18rem)] pr-3">
                          <OrderSummaryProductList items={cartItems} />
                        </ScrollArea>
                      </div>

                      <div>
                        <OrderSummaryBreakdown totalItems={totalItems} subtotal={subtotal} />
                      </div>
                    </div>
                  </DistortionWave>
                </motion.div>
              </div>

              {/* Mobile Fixed Bottom Summary Bar with Drawer */}
              <div className="lg:hidden">
                <Drawer>
                  {/* Persistent Mobile Bottom Action Bar */}
                  <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-neutral-200 z-40 px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_rgba(0,0,0,0.06)]">
                    <div className="flex items-center justify-between gap-3 max-w-2xl mx-auto">
                      <DrawerTrigger asChild>
                        <button
                          type="button"
                          className="flex flex-col text-left cursor-pointer group py-0.5 focus:outline-none min-w-0 shrink-0"
                          aria-label="Open order summary drawer"
                        >
                          <span className="text-[11px] font-medium text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                            <span>Summary</span>
                            <HugeiconsIcon
                              icon={ChevronUpIcon}
                              className="h-3.5 w-3.5 text-neutral-400 group-hover:text-neutral-900 transition-transform group-hover:-translate-y-0.5"
                            />
                          </span>
                          <span className="text-base sm:text-lg font-medium text-neutral-900 tabular-nums whitespace-nowrap">
                            ₹{subtotal.toLocaleString('en-IN')}
                          </span>
                        </button>
                      </DrawerTrigger>

                      <div className="flex-1 min-w-[140px] max-w-[200px] sm:max-w-[230px]">
                        <HoldToPayButton disabled={isCheckingOut} onHold={() => handleCheckout(false)} />
                      </div>
                    </div>
                  </div>

                  {/* Drawer Content */}
                  <DrawerContent className="max-h-[85dvh] bg-white rounded-t-[24px]">
                    <div className="mx-auto w-full max-w-lg sm:max-w-xl flex flex-col max-h-[85dvh]">
                      <DrawerHeader className="text-left pb-3 pt-4 px-5 border-b border-neutral-100 flex-shrink-0">
                        <div className="flex items-center justify-between">
                          <DrawerTitle className="text-lg font-medium tracking-tight text-neutral-900">
                            Order Summary
                          </DrawerTitle>
                          <DrawerClose asChild>
                            <button
                              type="button"
                              className="p-1 rounded-full text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 transition-colors"
                              aria-label="Close summary"
                            >
                              <HugeiconsIcon icon={Cancel01Icon} className="h-5 w-5" />
                            </button>
                          </DrawerClose>
                        </div>
                        <DrawerDescription className="text-xs text-neutral-500">
                          {totalItems} {totalItems === 1 ? 'item' : 'items'} in your cart
                        </DrawerDescription>
                      </DrawerHeader>

                      {/* Scrollable Products & Breakdown */}
                      <div className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
                        {/* Products List */}
                        <div>
                          <h3 className="text-xs font-medium uppercase tracking-wider text-neutral-400 mb-3">
                            Products
                          </h3>
                          <OrderSummaryProductList items={cartItems} />
                        </div>

                        {/* Pricing Breakdown */}
                        <OrderSummaryBreakdown
                          totalItems={totalItems}
                          subtotal={subtotal}
                          totalSize="mobile"
                        />

                        <div className="text-xs text-center text-neutral-500 px-2 leading-relaxed">
                          You will be redirected to Shopify to complete your purchase securely.
                        </div>
                      </div>

                      {/* Drawer Footer */}
                      <DrawerFooter className="pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] px-5 border-t border-neutral-100 flex-shrink-0">
                        <HoldToPayButton disabled={isCheckingOut} onHold={() => handleCheckout(false)} />
                      </DrawerFooter>
                    </div>
                  </DrawerContent>
                </Drawer>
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
          <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
            <AlertDialogCancel 
              onClick={() => {
                setConfirmDialogOpen(false)
                setItemToRemove(null)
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
                toast.info('Press and hold to remove from cart')
              }}
              className="w-full"
            >
              Hold to remove
            </HoldButton>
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

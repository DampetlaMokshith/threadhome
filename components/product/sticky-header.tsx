'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { addToCart } from '@/lib/supabase/cart'
import { getLoginUrl } from '@/lib/auth-redirect'
import { createClient } from '@/lib/supabase/client'
import { Persona } from '@/components/ai-elements/persona'
import { HobChatDialog } from '@/components/chat/hob-chat-dialog'
import { AppTooltip } from '@/components/ui/tooltip'
import { TextMorph } from '@/components/ui/text-morph'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { cn } from '@/lib/utils'

interface StickyHeaderProps {
  title: string
  price: number
  compareAtPrice: number | null
  productId: string
  productImage: string
  productUrl?: string
  brand?: string
  category?: string
  deliveryInfo?: string
  supportInfo?: string
  specifications?: Array<{ category?: string; specs: Array<{ label: string; value: string }> }>
  features?: Array<{ title: string; description: string }>
  variantId?: string
  isAvailable?: boolean
}

export function StickyHeader({
  title,
  price,
  compareAtPrice,
  productId,
  productImage,
  productUrl,
  brand,
  category,
  deliveryInfo,
  supportInfo,
  specifications,
  features,
  variantId,
  isAvailable = true,
}: StickyHeaderProps) {
  const router = useRouter()
  const saveAmount =
    compareAtPrice && compareAtPrice > price ? compareAtPrice - price : 0
  const settleSentinelRef = useRef<HTMLDivElement>(null)
  const [isSettled, setIsSettled] = useState(false)
  const [isHobOpen, setIsHobOpen] = useState(false)
  const [isOrbReady, setIsOrbReady] = useState(false)

  useEffect(() => {
    const sentinel = settleSentinelRef.current
    if (!sentinel) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSettled(entry.isIntersecting)
      },
      {
        rootMargin: '0px 0px -12px 0px',
        threshold: 0,
      }
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  const handleBuyNow = async () => {
    if (!isAvailable) {
      toast.error('This product is currently out of stock')
      return
    }

    try {
      // Check if user is logged in
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        toast.error('Please log in', {
          description: 'You need to be logged in to add items to cart',
          action: {
            label: 'Login',
            onClick: () => router.push(getLoginUrl()),
          },
        })
        return
      }

      if (!variantId) {
        toast.error('Product variant not found')
        return
      }

      await addToCart({
        product_id: productId,
        variant_id: variantId,
        title,
        price,
        compare_at_price: compareAtPrice,
        image: productImage,
        quantity: 1,
        brand
      })

      window.dispatchEvent(new Event('cartUpdated'))

      toast.success('Added to cart')
      router.push('/cart')
    } catch (error) {
      console.error('Error adding to cart:', error)
      toast.error('Failed to add to cart')
    }
  }

  return (
    <>
      <div
        role="region"
        aria-label="Product quick buy dock"
        className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mt-10 sm:mt-14 w-full px-2.5 sm:px-6 overflow-x-clip pointer-events-none flex justify-center"
      >
        <div className="relative flex items-stretch justify-center w-full max-w-4xl gap-0.5 isolate">
          {/* Progressive Blur Only Under Floating Dock (Fades Out Smoothly When Settled Below Support) */}
          <div
            className={cn(
              'progressive-blur-dock transition-opacity duration-300 ease-out',
              isSettled && !isHobOpen ? 'opacity-0' : 'opacity-100'
            )}
            aria-hidden="true"
          >
            <div></div>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>

            {/* Left Dock Module — Product Image, Title, Price & Buy Now */}
            <div className="pointer-events-auto relative z-10 flex-1 min-w-0 h-[52px] sm:h-14 rounded-l-[28px] rounded-r-[5px] bg-white backdrop-blur-xl border border-black/[0.08]">
              <div className="flex items-center justify-between h-full pl-2 pr-1.5 sm:pl-2.5 sm:pr-2 gap-2 sm:gap-3">
                {/* Main product image (mobile & desktop) */}
                {productImage && (
                  <div className="size-9 sm:size-10 rounded-[20px] overflow-hidden bg-neutral-50 shrink-0">
                    <Image
                      src={productImage}
                      alt={title}
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Mobile title fallback only when there is no discount */}
                {saveAmount <= 0 && (
                  <p className="sm:hidden type-link text-foreground font-medium line-clamp-1 flex-1 min-w-0">{title}</p>
                )}

                {/* Desktop Title — truncated cleanly (use <p> so PDP has a single semantic <h1>) */}
                <p className="hidden sm:block type-link text-foreground font-medium line-clamp-1 flex-1 min-w-0">{title}</p>

                {/* Price (desktop) / Off! (mobile) & Buy Now aligned right against split */}
                <div className="flex items-center gap-1.5 sm:gap-3 flex-shrink-0">
                  {saveAmount > 0 && (
                    <span className="sm:hidden type-large-body leading-none text-foreground font-medium whitespace-nowrap tabular-nums tracking-tight">
                      <TextMorph>₹{saveAmount.toLocaleString('en-IN')}</TextMorph> Off!
                    </span>
                  )}

                  <div className="hidden sm:flex items-baseline gap-2">
                    {/* Strikethrough — hidden on mobile */}
                    {compareAtPrice && compareAtPrice > price && (
                      <span className="type-small-body-14 leading-none text-neutral-400 whitespace-nowrap tabular-nums relative after:content-[''] after:pointer-events-none after:absolute after:-inset-x-0.5 after:top-1/2 after:h-[1.5px] after:-translate-y-1/2 after:bg-neutral-400">
                        <TextMorph>₹{compareAtPrice.toLocaleString('en-IN')}</TextMorph>
                      </span>
                    )}
                    <span className="type-large-body leading-none text-foreground font-medium whitespace-nowrap tabular-nums tracking-tight">
                      <TextMorph>₹{price.toLocaleString('en-IN')}</TextMorph>
                    </span>
                  </div>

                  <Button
                    onClick={handleBuyNow}
                    disabled={!isAvailable}
                    className="type-small-body bg-red-600 hover:bg-red-700 disabled:bg-neutral-300 disabled:text-neutral-600 disabled:cursor-not-allowed text-white px-3 sm:px-5 h-9 sm:h-10 rounded-l-[20px] rounded-r-[10px] inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.97] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] shrink-0"
                  >
                    <Trolley01DuotoneIcon
                      size={16}
                      primaryColor={isAvailable ? '#ffffff' : '#525252'}
                      secondaryColor={isAvailable ? 'rgba(255,255,255,0.65)' : 'rgba(82,82,82,0.45)'}
                      strokeWidth={2}
                      className="shrink-0 sm:w-[17px] sm:h-[17px]"
                    />
                    <TextMorph>{isAvailable ? 'Buy Now' : 'Out of Stock'}</TextMorph>
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Dock Module — Split Ask AI Capsule */}
            <div className="pointer-events-auto relative z-10 flex-shrink-0 rounded-l-[5px] rounded-r-[28px] bg-white backdrop-blur-xl border border-black/[0.08] flex items-center h-[52px] sm:h-14 p-1.5 sm:p-2">
              <AppTooltip content="Ask Hob AI" side="top">
                <button
                  type="button"
                  onClick={() => setIsHobOpen((prev) => !prev)}
                  aria-label="Ask Hob AI about this product"
                  aria-expanded={isHobOpen}
                  style={{
                    backgroundImage: "url('/image%20copy.webp')",
                    backgroundSize: 'cover',
                    backgroundPosition: '50% 86%',
                  }}
                  className="relative overflow-hidden h-9 sm:h-10 pl-3 pr-1.5 sm:pl-4 sm:pr-1.5 rounded-l-[10px] rounded-r-[20px] bg-[#060918] text-white border border-white/15 shadow-sm inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer hover:brightness-110 transition-[transform,filter] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] shrink-0"
                >
                  <span className="relative z-10 text-xs sm:text-sm font-medium tracking-[-0.01em] whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                    Ask Hob
                  </span>
                  <span className="relative z-10 size-6 sm:size-7 rounded-full overflow-hidden flex items-center justify-center shrink-0">
                    {!isOrbReady && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#f5b8e8_0%,#d946b8_48%,#86198f_100%)] opacity-85"
                      />
                    )}
                    <Persona
                      variant="opal"
                      state={isHobOpen ? 'listening' : 'idle'}
                      onReady={() => setIsOrbReady(true)}
                      className="size-6 sm:size-7"
                    />
                  </span>
                </button>
              </AppTooltip>
            </div>
          </div>
        </div>

      {/* Sentinel below Support section to smoothly fade blur pedestal once dock settles */}
      <div ref={settleSentinelRef} aria-hidden="true" className="h-px w-full pointer-events-none" />

      {/* Hob Home Appliances AI Chatbot */}
      <HobChatDialog
        open={isHobOpen}
        onOpenChange={setIsHobOpen}
        product={{
          title,
          productImage,
          productUrl,
          price,
          compareAtPrice,
          brand,
          category,
          deliveryInfo,
          supportInfo,
          specifications,
          features,
        }}
      />
    </>
  )
}

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { HeroCarousel } from '@/components/home/hero-carousel'
import { HomeCornerAdBanner } from '@/components/home/home-corner-ad-banner'
import { ScratchToReveal } from '@/components/ui/scratch-to-reveal'
import MarqueeReviews from '@/components/ui/marquee-reviews'
import { toast } from 'sonner'

export interface PromoCategory {
  _id: string
  name: string
  slug: string
}

export interface ActiveCoupon {
  code: string
  discountType?: 'percentage' | 'fixed_amount' | 'free_shipping'
  discountValue?: number
  endDate?: string
  minimumOrderValue?: number
}

const DEFAULT_PROMO_CATEGORIES: PromoCategory[] = [
  { _id: 'cat-refrigerator', name: 'Refrigerator', slug: 'refrigerator' },
  { _id: 'cat-television', name: 'Television', slug: 'television' },
  { _id: 'cat-washing-machine', name: 'Washing Machine', slug: 'washing-machine' },
]

const DEFAULT_COUPON: ActiveCoupon = {
  code: 'NEWYEAR26',
  discountType: 'percentage',
  discountValue: 50,
  minimumOrderValue: 0,
}

function getCountdownTargetMs(couponEndDate?: string): number {
  const now = Date.now()
  if (couponEndDate) {
    const parsed = Date.parse(couponEndDate)
    if (!Number.isNaN(parsed) && parsed > now && parsed - now < 100 * 3600 * 1000) {
      return parsed
    }
  }

  // Daily flash deal countdown to midnight IST (+05:30)
  const istOffsetMs = 5.5 * 60 * 60 * 1000
  const istNow = new Date(now + istOffsetMs)
  const istNextMidnight = Date.UTC(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth(),
    istNow.getUTCDate() + 1,
    0,
    0,
    0,
    0
  )
  return istNextMidnight - istOffsetMs
}

function formatRemaining(targetMs: number) {
  const diffSeconds = Math.max(0, Math.floor((targetMs - Date.now()) / 1000))
  const hours = Math.floor(diffSeconds / 3600)
  const minutes = Math.floor((diffSeconds % 3600) / 60)
  const seconds = diffSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return { hours: pad(hours), minutes: pad(minutes), seconds: pad(seconds) }
}

interface HomeClientProps {
  initialCategories: PromoCategory[]
  initialCoupon: ActiveCoupon | null
}

export function HomeClient({ initialCategories, initialCoupon }: HomeClientProps) {
  const categories = initialCategories.length > 0 ? initialCategories : DEFAULT_PROMO_CATEGORIES
  const coupon = initialCoupon?.code ? initialCoupon : DEFAULT_COUPON

  const [timeLeft, setTimeLeft] = useState({ hours: '00', minutes: '00', seconds: '00' })
  const [scratched, setScratched] = useState(false)

  useEffect(() => {
    const updateClock = () => {
      const target = getCountdownTargetMs(coupon.endDate)
      setTimeLeft(formatRemaining(target))
    }

    updateClock()
    const timer = setInterval(updateClock, 1000)
    return () => clearInterval(timer)
  }, [coupon.endDate])

  const promoCode = coupon.code || 'NEWYEAR26'
  const offerHeadline =
    coupon.discountType === 'free_shipping'
      ? 'Free Express Shipping'
      : coupon.discountType === 'fixed_amount' && coupon.discountValue
        ? `Get Extra ₹${coupon.discountValue.toLocaleString('en-IN')} OFF`
        : `Get Extra ${coupon.discountValue ?? 50}% OFF`

  const offerCondition =
    coupon.minimumOrderValue && coupon.minimumOrderValue > 0
      ? `Valid on orders above ₹${coupon.minimumOrderValue.toLocaleString('en-IN')}.`
      : 'Applicable on curated home appliances.'

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(promoCode)
      toast.success(`Copied ${promoCode}`, {
        description: 'Apply this promo code at checkout.',
      })
    } catch {
      toast.info(`Promo code: ${promoCode}`, {
        description: 'Apply this code at checkout for instant savings.',
      })
    }
  }

  return (
    <>
      <Navbar />

      {/* Hero Section */}
      <HeroCarousel />

      <main className="min-h-screen bg-white">
        <h1 className="sr-only">
          ThreadHome — Curated Home Appliances &amp; Consumer Electronics
        </h1>

        {/* Scratch Card Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div
            className="relative py-12 sm:py-14 overflow-hidden rounded-2xl"
            style={{
              background: '#dc2626',
            }}
          >
            {/* Decorative Background Pattern */}
            <div
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: `radial-gradient(circle, black 1px, transparent 1px)`,
                backgroundSize: '24px 24px',
              }}
            />

            <div className="relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center px-4 sm:px-6 md:px-8">
                {/* Left side - Text content */}
                <div className="animate-fade-in-left">
                  <div>
                    {/* Live Flash Deal Countdown Timer */}
                    <div className="flex items-center gap-3 mb-6" aria-live="off">
                      <div className="text-center">
                        <div className="type-h1 text-white tabular-nums">{timeLeft.hours}</div>
                        <div className="type-body-12 text-white/80 tracking-wider mt-1">HOURS</div>
                      </div>
                      <div className="text-3xl text-white font-medium">:</div>
                      <div className="text-center">
                        <div className="type-h1 text-white tabular-nums">{timeLeft.minutes}</div>
                        <div className="type-body-12 text-white/80 tracking-wider mt-1">MINS</div>
                      </div>
                      <div className="text-3xl text-white font-medium">:</div>
                      <div className="text-center">
                        <div className="type-h1 text-white tabular-nums">{timeLeft.seconds}</div>
                        <div className="type-body-12 text-white/80 tracking-wider mt-1">SECS</div>
                      </div>
                    </div>

                    <p className="type-large-body text-white mb-6 font-normal">
                      Limited-time savings on flagship refrigerators, smart TVs, and washing machines with free insured delivery across India.
                    </p>

                    {/* Clickable Appliance Category Buttons */}
                    <div className="flex flex-wrap gap-3">
                      {categories.map((category) => (
                        <Link
                          key={category._id}
                          href={`/categories/${encodeURIComponent(category.slug)}`}
                          className="type-small-body px-5 py-2.5 bg-transparent border-2 border-white text-white rounded-full hover:bg-white hover:text-red-600 transition-all uppercase"
                        >
                          {category.name.trim()}
                        </Link>
                      ))}
                      <Link
                        href="/products"
                        className="type-small-body px-5 py-2.5 bg-white text-red-600 border-2 border-white rounded-full hover:bg-transparent hover:text-white transition-all uppercase"
                      >
                        ALL APPLIANCES
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Right side - Scratch card */}
                <div className="flex justify-center lg:justify-end animate-fade-in-right">
                  <ScratchToReveal
                    width={300}
                    height={300}
                    minScratchPercentage={70}
                    className="flex items-center justify-center overflow-hidden rounded-2xl border-4 border-white shadow-2xl"
                    gradientColors={["#667eea", "#764ba2", "#f093fb"]}
                    onComplete={() => {
                      setScratched(true)
                      toast.success(`Unlocked ${promoCode}!`, {
                        description: 'Click the card anytime to copy the code.',
                      })
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      aria-label={`Copy promo code ${promoCode}`}
                      className="flex flex-col items-center justify-center p-8 text-center bg-white w-full h-full cursor-pointer focus-visible:outline-none"
                    >
                      <div className="bg-white rounded-xl px-8 py-6 shadow-lg">
                        <div className="type-h1 text-foreground tracking-wider">
                          {promoCode}
                        </div>
                      </div>
                      <div className="type-title text-foreground mt-4 mb-2">
                        {offerHeadline}
                      </div>
                      <div className="type-small-body-14 text-gray-600">
                        {offerCondition}
                      </div>
                      {scratched && (
                        <div className="mt-2 text-xs font-medium text-red-600">
                          Click to copy code
                        </div>
                      )}
                    </button>
                  </ScratchToReveal>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Reviews Section */}
        <section className="py-12 sm:py-16 md:py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 md:mb-12">
            <h2 className="type-h2 text-black text-center mb-3 sm:mb-4">
              What Our Customers Say
            </h2>
            <p className="type-large-body font-normal text-gray-600 text-center max-w-2xl mx-auto">
              Join thousands of happy customers who love shopping with ThreadHome
            </p>
          </div>
          <MarqueeReviews />
        </section>
      </main>

      <HomeCornerAdBanner />
      <Footer showProductCatalog={true} />
    </>
  )
}

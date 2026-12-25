'use client'

import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { useState, useEffect, useRef } from 'react'
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'

const ProductInfiniteCanvas = dynamic(
  () => import('@/components/home/product-infinite-canvas').then((m) => m.ProductInfiniteCanvas),
  { ssr: false }
)
import { VibrantBrandLogo } from '@/components/layout/vibrant-brand-logo'
import { MailAtSignIcon } from '@/components/icons/mail-at-sign-icon'
import { ButtonWithIconDemo } from '@/components/shadcn-space/button/button-01'
import { fetchSanity } from '@/sanity/lib/fetch'
import { toast } from 'sonner'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { formatDisplayLabel } from '@/lib/utils'

interface Brand {
  _id?: string
  name: string
  slug: string | { current: string }
}

interface Category {
  _id?: string
  name: string
  slug: string | { current: string }
}

interface Product {
  _id?: string
  title: string
  slug: string | { current: string }
}

interface FooterProps {
  showProductCatalog?: boolean
}

const DEFAULT_PRODUCTS: Product[] = []

const DEFAULT_CATEGORIES = [
  { name: 'Television', slug: 'television' },
  { name: 'Refrigerator', slug: 'refrigerator' },
  { name: 'Washing Machine', slug: 'washing-machine' },
]

const DEFAULT_BRANDS = [
  { name: 'Samsung', slug: 'samsung' },
  { name: 'LG', slug: 'lg' },
]

export default function Footer({ showProductCatalog = false }: FooterProps) {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [isMobileViewport, setIsMobileViewport] = useState<boolean | null>(null)
  const [canvasNearViewport, setCanvasNearViewport] = useState(false)
  const canvasSentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const sync = () => setIsMobileViewport(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!showProductCatalog || canvasNearViewport) return
    const node = canvasSentinelRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setCanvasNearViewport(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setCanvasNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: '500px 0px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [showProductCatalog, canvasNearViewport])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [brandsData, categoriesData, productsData] = await Promise.all([
          fetchSanity<Brand[]>(`*[_type == "brand" && isFeatured == true] | order(name asc) [0...5] {
            _id,
            name,
            "slug": slug.current
          }`),
          fetchSanity<Category[]>(`*[_type == "category"] | order(name asc) [0...5] {
            _id,
            name,
            "slug": slug.current
          }`),
          fetchSanity<Product[]>(`*[_type == "productContent" && isActive == true] | order(isFeatured desc, publishedAt desc) [0...5] {
            _id,
            "title": coalesce(customTitle, shopifyProduct->store.title),
            "slug": slug.current
          }`)
        ])
        if (brandsData?.length) setBrands(brandsData)
        if (categoriesData?.length) setCategories(categoriesData)
        if (productsData?.length) setProducts(productsData)
      } catch (error) {
        if (process.env.NODE_ENV === 'development') console.error('Error fetching footer data:', error)
      }
    }

    fetchData()
  }, [])

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSubmitting) return

    const trimmed = email.trim()
    if (!trimmed) {
      setEmailError('Please fill out this field.')
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(trimmed)) {
      setEmailError('Please enter a valid email address.')
      return
    }

    setEmailError(null)
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        const message = typeof data?.error === 'string'
          ? data.error
          : 'Unable to subscribe right now. Please try again.'
        if (response.status === 400) {
          setEmailError(message)
        } else {
          toast.error('Subscription failed', { description: message })
        }
        return
      }

      if (data?.alreadySubscribed) {
        toast.info("You're already subscribed!", {
          description: 'We already have your email on the ThreadHome deals list.',
        })
      } else {
        toast.success('Thank you for subscribing!', {
          description: 'Exclusive deals & updates are on the way.',
          action: {
            label: 'Browse Products',
            onClick: () => { window.location.href = '/products' },
          },
        })
      }
      setEmail('')
    } catch {
      toast.error('Subscription failed', {
        description: 'Network error. Please check your connection and try again.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getSlugString = (slug: string | { current: string }) => {
    return typeof slug === 'string' ? slug : slug?.current || ''
  }

  const displayProducts = products.length ? products : DEFAULT_PRODUCTS
  const displayCategories = categories.length ? categories : DEFAULT_CATEGORIES
  const displayBrands = brands.length ? brands : DEFAULT_BRANDS

  return (
    <footer className="bg-white text-foreground font-switzer overflow-hidden">
      {/* Product Images Catalog Section - mounted on scroll proximity for fast initial TBT & LCP */}
      {showProductCatalog && (
        <div ref={canvasSentinelRef}>
          {canvasNearViewport ? (
            <ProductInfiniteCanvas />
          ) : (
            <section className="py-12 sm:py-16 md:py-20 bg-white overflow-hidden" aria-hidden="true">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="w-full h-[540px] sm:h-[560px] md:h-[580px] lg:h-[610px] rounded-2xl sm:rounded-3xl bg-[#1a1b1e] border border-neutral-200" />
              </div>
            </section>
          )}
        </div>
      )}

      {/* Top CTA Banner */}
      <div className="mx-auto max-w-7xl px-5 sm:px-8 pt-16 sm:pt-20 lg:pt-24 pb-6 sm:pb-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <h2 className="max-w-2xl text-[clamp(1.4rem,2.5vw,2.25rem)] leading-tight font-medium tracking-tight text-balance">
            <span className="text-foreground">Find what makes your home feel complete.</span>{' '}
            <span className="text-muted-foreground">Curated appliances crafted for modern living.</span>
          </h2>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <form onSubmit={handleSubscribe} noValidate className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
              {/* Mail Input Pill mirroring Navbar Search architecture */}
              <Tooltip open={!!emailError} onOpenChange={(open) => !open && setEmailError(null)}>
                <TooltipTrigger asChild>
                  <div
                    className={`relative flex items-center gap-2.5 px-4 h-12 rounded-full bg-white border-2 transition-all w-full sm:w-64 md:w-72 ${
                      emailError
                        ? 'border-red-500 ring-2 ring-red-500/15 shadow-xs'
                        : 'border-gray-300 focus-within:border-black focus-within:shadow-xs'
                    }`}
                  >
                    <MailAtSignIcon
                      size={22}
                      className={`shrink-0 translate-y-[-0.5px] transition-colors ${
                        emailError ? 'text-red-500' : 'text-neutral-500'
                      }`}
                    />
                    <div className="flex-1 flex items-center min-w-0">
                      <SmoothInput
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          if (emailError) setEmailError(null)
                        }}
                        placeholder="Enter your email"
                        aria-label="Email address"
                        disabled={isSubmitting}
                        fontSize={15}
                        type="email"
                        className="w-full bg-transparent text-[15px] font-normal text-black placeholder:text-neutral-400 outline-none caret-transparent disabled:opacity-60"
                        wrapperClassName="w-full bg-transparent p-0 max-w-none border-0 has-[:focus-visible]:outline-none"
                        caretClassName="bg-black w-[1.5px] h-[18px] rounded-none"
                      />
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  align="start"
                  sideOffset={8}
                  className="flex items-center gap-2"
                >
                  <span className="flex items-center justify-center size-3.5 rounded-full bg-amber-500 text-black text-[10px] font-bold leading-none">!</span>
                  <span>{emailError}</span>
                </TooltipContent>
              </Tooltip>
              <ButtonWithIconDemo type="submit" disabled={isSubmitting} className="shrink-0">
                {isSubmitting ? 'Subscribing...' : 'Subscribe'}
              </ButtonWithIconDemo>
            </form>
          </div>
        </div>
      </div>

      {/* Links Grid */}
      <div className="text-foreground mt-6 sm:mt-8 lg:mt-12">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 relative z-10 pt-8 sm:pt-10 lg:pt-14">
          {(() => {
            const companyCol = (
              <div className="lg:col-span-2">
                <p className="text-foreground text-xs sm:text-sm font-medium tracking-normal mb-3.5 sm:mb-4">Company</p>
                <ul className="space-y-2 sm:space-y-1.5">
                  <li>
                    <Link href="/about" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link href="/about#contact" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Contact
                    </Link>
                  </li>
                  <li>
                    <Link href="/orders" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      My Orders
                    </Link>
                  </li>
                  <li>
                    <Link href="/directory" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Store Directory
                    </Link>
                  </li>
                  <li>
                    <Link href="/cart" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Cart
                    </Link>
                  </li>
                  <li>
                    <Link href="/wishlist" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Wishlist
                    </Link>
                  </li>
                </ul>
              </div>
            )

            const brandCol = (
              <div className="lg:col-span-2">
                <p className="text-foreground text-xs sm:text-sm font-medium tracking-normal mb-3.5 sm:mb-4">Brand</p>
                <ul className="space-y-2 sm:space-y-1.5">
                  {displayBrands.slice(0, 5).map((brand, idx) => (
                    <li key={idx}>
                      <Link
                        href={`/brands/${getSlugString(brand.slug)}`}
                        className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5"
                      >
                        {formatDisplayLabel(brand.name)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )

            const categoryCol = (
              <div className="lg:col-span-2">
                <p className="text-foreground text-xs sm:text-sm font-medium tracking-normal mb-3.5 sm:mb-4">Category</p>
                <ul className="space-y-2 sm:space-y-1.5">
                  {displayCategories.slice(0, 5).map((category, idx) => (
                    <li key={idx}>
                      <Link
                        href={`/categories/${getSlugString(category.slug)}`}
                        className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5"
                      >
                        {formatDisplayLabel(category.name)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )

            const productCol = displayProducts.length > 0 ? (
              <div className="lg:col-span-2">
                <p className="text-foreground text-xs sm:text-sm font-medium tracking-normal mb-3.5 sm:mb-4">Product</p>
                <ul className="space-y-2 sm:space-y-1.5">
                  {displayProducts.slice(0, 5).map((product, idx) => (
                    <li key={idx}>
                      <Link
                        href={`/products/${getSlugString(product.slug)}`}
                        className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors line-clamp-2 py-0.5"
                      >
                        {product.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null

            const connectCol = (
              <div className="lg:col-span-2">
                <p className="text-foreground text-xs sm:text-sm font-medium tracking-normal mb-3.5 sm:mb-4">Connect</p>
                <ul className="space-y-2 sm:space-y-1.5">
                  <li>
                    <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Instagram
                    </a>
                  </li>
                  <li>
                    <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Twitter
                    </a>
                  </li>
                  <li>
                    <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      Facebook
                    </a>
                  </li>
                  <li>
                    <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground text-xs sm:text-sm font-normal transition-colors block py-0.5">
                      YouTube
                    </a>
                  </li>
                </ul>
              </div>
            )

            return (
              <>
                {/* Mobile (< sm): 2 independent flex columns so Category/Connect never stretch to Product height */}
                {isMobileViewport !== false && (
                  <div className="sm:hidden space-y-8">
                    <div>
                      <VibrantBrandLogo variant="standalone" iconSize={32} showLabel={false} />
                    </div>
                    <div className="grid grid-cols-2 gap-x-8 items-start">
                      <div className="flex flex-col gap-8 min-w-0">
                        {companyCol}
                        {categoryCol}
                        {connectCol}
                      </div>
                      <div className="flex flex-col gap-8 min-w-0">
                        {brandCol}
                        {productCol}
                      </div>
                    </div>
                  </div>
                )}

                {/* Desktop & Tablet (sm+): single 3/12-column grid */}
                {isMobileViewport !== true && (
                  <div className="hidden sm:grid gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-12">
                    <div className="sm:col-span-3 lg:col-span-2 mb-2 lg:mb-0">
                      <VibrantBrandLogo variant="standalone" iconSize={32} showLabel={false} />
                    </div>
                    {companyCol}
                    {brandCol}
                    {categoryCol}
                    {productCol}
                    {connectCol}
                  </div>
                )}
              </>
            )
          })()}
        </div>

        {/* Watercolor Illustration + Animated Boat Section */}
        {/* Constrained to max-w-[1920px] and aspect-[3/1] so it scales proportionally from 25% to 500% zoom without runaway height or position drift */}
        <div className="relative mt-8 sm:mt-10 lg:mt-12 mx-auto w-full max-w-[1920px] select-none aspect-[3/1]">
          <span className="sm:hidden absolute top-2 right-3 z-20 text-neutral-700/80 text-[10px] font-normal tracking-tight whitespace-nowrap text-right select-none pointer-events-auto">
            © {new Date().getFullYear()} ThreadHome. All rights reserved.
          </span>
          <Image
            src="/footerhome.webp"
            alt="ThreadHome Village"
            width={2560}
            height={853}
            quality={80}
            sizes="(max-width: 1920px) 100vw, 1920px"
            loading="eager"
            className="pointer-events-none w-full h-full object-cover object-bottom select-none"
          />
          <Image
            src="/image.png"
            alt="Boat"
            width={290}
            height={94}
            quality={80}
            sizes="(max-width: 640px) 160px, 290px"
            loading="eager"
            className="footer-boat pointer-events-none absolute select-none"
          />
        </div>
      </div>

      {/* Bottom Section - Large ThreadHome Text */}
      <section className="relative w-full overflow-hidden text-center text-white flex items-center justify-center mx-auto pointer-events-none -mt-8 sm:-mt-12 md:-mt-16 lg:-mt-22 xl:-mt-26">
        <div className="text-[4.5rem] tracking-tighter sm:text-[10rem] md:text-[12rem] lg:text-[15rem] leading-[1] font-medium duration-200 -mb-[3%] sm:-mb-[3%] ease-in-out drop-shadow-xl whitespace-nowrap text-white">
          ThreadHome
        </div>

        {/* Bottom Copyright - Fluid & Screen Size Responsive (Desktop only; mobile sits top-right on footer image) */}
        <div className="hidden sm:block absolute inset-x-0 bottom-2 sm:bottom-3.5 z-30 pointer-events-auto">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 flex justify-center sm:justify-end">
            <span className="text-muted-foreground text-[10px] xs:text-[11px] sm:text-xs font-normal tracking-tight whitespace-nowrap text-center sm:text-right select-none">
              © {new Date().getFullYear()} ThreadHome. All rights reserved.
            </span>
          </div>
        </div>

        {/* Progressive Blur Layer (Kobbe.io Replica inverted for footer baseline) */}
        <div className="progressive-blur-bottom" aria-hidden="true">
          <div></div>
          <div></div>
          <div></div>
          <div></div>
          <div></div>
          <div></div>
        </div>
      </section>
    </footer>
  )
}

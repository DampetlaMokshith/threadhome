'use client'

import { useState, useMemo, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  CheckmarkBadge01Icon,
  CheckmarkCircle01Icon,
  FavouriteIcon,
  PackageIcon,
  ShoppingBag01Icon,
  StarIcon,
} from '@hugeicons/core-free-icons'
import ProductCard from '@/components/product/product-card'
import { CoverFlow, type CoverFlowItem } from '@/components/ui/CoverFlow'
import { AnimatedList } from '@/components/ui/animated-list'
import { StaggerBlurEffect } from '@/components/ui/stagger-blur-effect'
import { ShowcasePointer } from '@/components/showcase-pointer'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { DotMap } from '@/components/dithercn/dot-map'
import { NumberTicker } from '@/components/shadcn-space/number-ticker/number-ticker-01'
import { Card03 } from '@/components/shadcn-space/card/card-03'
import { Card04 } from '@/components/shadcn-space/card/card-04'
import { Card05 } from '@/components/shadcn-space/card/card-05'
import { TextMorph } from '@/components/ui/text-morph'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import { sound } from '@/lib/sound'
import { useSharedHoverIndicator } from '@/lib/use-shared-hover-indicator'
import { cn, formatDisplayLabel } from '@/lib/utils'
import type { Product } from '@/types/product'

export interface HomeCategory {
  _id: string
  name: string
  slug: { current: string }
  image?: unknown
  description?: string
  isFeatured?: boolean
}

export interface HomeBrand {
  _id: string
  name: string
  slug: { current: string }
  logo?: unknown
  description?: string
  isFeatured?: boolean
}

interface CoverFlowEntry extends CoverFlowItem {
  href: string
  isProduct?: boolean
}

const SUPPLEMENTAL_COVER_ITEMS: CoverFlowEntry[] = [
  {
    id: 'editorial-living',
    title: 'Architectural Living',
    subtitle: '4K OLED & Neo QLED Displays',
    image:
      'https://images.pexels.com/photos/4009402/pexels-photo-4009402.jpeg?auto=compress&cs=tinysrgb&w=800',
    href: '/categories/television',
  },
  {
    id: 'editorial-kitchen',
    title: 'Quiet Cooling Architecture',
    subtitle: 'Convertible Inverter Refrigeration',
    image:
      'https://images.pexels.com/photos/5824901/pexels-photo-5824901.jpeg?auto=compress&cs=tinysrgb&w=800',
    href: '/categories/refrigerator',
  },
  {
    id: 'editorial-laundry',
    title: 'Precision Fabric Care',
    subtitle: 'Hard-Water Direct Drive Systems',
    image:
      'https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?auto=compress&cs=tinysrgb&w=800',
    href: '/categories/washing-machine',
  },
  {
    id: 'editorial-studio',
    title: 'Modern Interior Suite',
    subtitle: 'Curated Home Hardware',
    image:
      'https://images.pexels.com/photos/1444416/pexels-photo-1444416.jpeg?auto=compress&cs=tinysrgb&w=800',
    href: '/products',
  },
]

const LIVE_CARE_FEED = [
  {
    title: 'Order #1041 Dispatched',
    subtitle: 'Neo QLED QN70F · Indiranagar Hub',
    time: '2m',
    thumb: '/grainient/red-aura.png',
    icon: PackageIcon,
  },
  {
    title: 'GST Tax Invoice Synced',
    subtitle: 'Business GSTIN · Instant PDF',
    time: '6m',
    thumb: '/grainient/astral.png',
    icon: ShoppingBag01Icon,
  },
  {
    title: '2-Year Warranty Active',
    subtitle: 'LG Door Cooling+ · Digital Manual',
    time: '14m',
    thumb: '/grainient/temporal-1.png',
    icon: CheckmarkBadge01Icon,
  },
  {
    title: 'OTP Handover Scheduled',
    subtitle: 'Verified courier · White-glove slot',
    time: '28m',
    thumb: '/grainient/liquid-glass.png',
    icon: CheckmarkCircle01Icon,
  },
  {
    title: '7-Day Doorstep Protection',
    subtitle: 'Insured transit coverage active',
    time: '1h',
    thumb: '/grainient/opal.png',
    icon: CheckmarkBadge01Icon,
  },
] as const

const GLOBAL_HUBS = [
  { at: [37.62, -122.38], label: 'SFO' },
  { at: [40.71, -74.01], label: 'NYC' },
  { at: [-23.43, -46.47], label: 'GRU' },
  { at: [51.47, -0.45], label: 'LHR' },
  { at: [12.97, 77.59], label: 'BLR' },
  { at: [1.36, 103.99], label: 'SIN' },
  { at: [35.77, 140.39], label: 'NRT' },
  { at: [-33.95, 151.18], label: 'SYD' },
] as const

const GLOBAL_ARCS = [
  { from: [37.62, -122.38], to: [51.47, -0.45] },
  { from: [51.47, -0.45], to: [12.97, 77.59] },
  { from: [12.97, 77.59], to: [35.77, 140.39] },
  { from: [40.71, -74.01], to: [-23.43, -46.47] },
  { from: [12.97, 77.59], to: [1.36, 103.99] },
  { from: [1.36, 103.99], to: [-33.95, 151.18] },
] as const

const ASSURANCE_PILLARS = [
  {
    icon: PackageIcon,
    title: 'Free Insured Delivery',
    description: '2–4 business day dispatch across India with full transit insurance.',
  },
  {
    icon: CheckmarkBadge01Icon,
    title: '2-Year Warranty',
    description: 'Complimentary coverage plus interactive manuals inside every account.',
  },
  {
    icon: CheckmarkCircle01Icon,
    title: '7-Day Easy Returns',
    description: 'Hassle-free doorstep pickup when specifications do not match your space.',
  },
  {
    icon: ShoppingBag01Icon,
    title: 'GST Tax Invoices',
    description: 'Business GSTIN & residential tax invoices generated at checkout.',
  },
] as const

const PROOF_METRICS = [
  {
    end: 4.9,
    decimals: 1,
    suffix: '/5',
    locale: false,
    label: 'Average Rating',
    detail: 'Across verified appliance orders',
  },
  {
    end: 12480,
    decimals: 0,
    suffix: '+',
    locale: true,
    label: 'Homes Equipped',
    detail: 'Insured pan-India deliveries',
  },
  {
    end: 98.6,
    decimals: 1,
    suffix: '%',
    locale: false,
    label: 'On-Time Dispatch',
    detail: '2–4 business day arrival window',
  },
  {
    end: 24,
    decimals: 0,
    suffix: ' mo',
    locale: false,
    label: 'Warranty Cover',
    detail: 'Complimentary on every order',
  },
] as const

const HOME_REVIEWS = [
  {
    initials: 'AR',
    name: 'Ananya Rao',
    city: 'Bengaluru',
    product: 'Samsung 55" Neo QLED 4K',
    quote:
      'Used ThreadHome’s Ask Hob AI to check glare handling for a south-facing living room before ordering. Delivered to Indiranagar in 48 hours with the GST invoice ready in my account.',
  },
  {
    initials: 'VM',
    name: 'Vikramaditya Menon',
    city: 'Mumbai',
    product: 'LG 242L Door Cooling+ Fridge',
    quote:
      'Zero delivery anxiety — packed tightly with transit insurance, whisper-quiet compressor, and the digital product manual inside My Orders is super thoughtful.',
  },
  {
    initials: 'SK',
    name: 'Siddharth Kulkarni',
    city: 'Pune',
    product: 'LG 9Kg Hard Water Washer',
    quote:
      'Finally an appliance store that feels calm instead of cluttered with fake timers. Transparent specifications, quick checkout, and solid hard-water wash cycles.',
  },
  {
    initials: 'ND',
    name: 'Neha Deshmukh',
    city: 'Hyderabad',
    product: 'Samsung Neo QLED QN70F',
    quote:
      'Ordered for our new apartment and scheduled handover cleanly with OTP verification. Picture contrast in daylight is noticeably sharper than our older LED.',
  },
  {
    initials: 'RG',
    name: 'Rohan Gupta',
    city: 'Gurugram',
    product: 'LG Double Door Refrigerator',
    quote:
      'Needed a valid business GST tax invoice and quick dispatch before moving in. Everything synced neatly under Payments & GST without calling support once.',
  },
  {
    initials: 'PS',
    name: 'Priya Subramanian',
    city: 'Chennai',
    product: 'LG 9Kg Top Load Washer',
    quote:
      'Tracked every dispatch milestone cleanly on mobile and appreciated the 2-year warranty documentation bundled straight onto the order page.',
  },
] as const

/* -------------------------------------------------------------------------- */
/* Section 2: 3D Planes Cover Flow — Flagship Hardware & Interiors Stage      */
/* -------------------------------------------------------------------------- */
export function CoverFlowShowcaseSection({ products }: { products: Product[] }) {
  const router = useRouter()

  const { items, productImages } = useMemo(() => {
    const productEntries: CoverFlowEntry[] = products
      .filter((p) => Boolean(p.shopifyProduct?.store?.previewImageUrl))
      .slice(0, 3)
      .map((p) => {
        const price =
          p.shopifyProduct.store.variants?.[0]?.store?.price ??
          p.shopifyProduct.store.priceRange?.minVariantPrice
        const brand = p.brand?.name || p.shopifyProduct.store.vendor || 'ThreadHome'
        return {
          id: p._id,
          image: p.shopifyProduct.store.previewImageUrl,
          title: p.title,
          subtitle: price
            ? `${brand} · ₹${price.toLocaleString('en-IN')}`
            : brand,
          href: `/products/${encodeURIComponent(p.slug.current)}`,
          isProduct: true,
        }
      })

    const combined: CoverFlowEntry[] = [
      SUPPLEMENTAL_COVER_ITEMS[0],
      ...(productEntries[0] ? [productEntries[0]] : []),
      SUPPLEMENTAL_COVER_ITEMS[1],
      ...(productEntries[1] ? [productEntries[1]] : []),
      SUPPLEMENTAL_COVER_ITEMS[2],
      ...(productEntries[2] ? [productEntries[2]] : []),
      SUPPLEMENTAL_COVER_ITEMS[3],
    ]

    return {
      items: combined,
      productImages: new Set(productEntries.map((p) => p.image)),
    }
  }, [products])

  const initialIndex = Math.min(3, Math.max(0, Math.floor(items.length / 2)))
  const [activeIdx, setActiveIdx] = useState(initialIndex)
  const activeItem = items[activeIdx] ?? items[0]

  return (
    <section
      style={{ '--background': '#111214' } as React.CSSProperties}
      className="dark relative z-10 rounded-t-[28px] sm:rounded-t-[40px] bg-[#111214] text-white pt-12 pb-12 sm:pt-16 sm:pb-16 font-switzer overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4 sm:mb-6">
          <div>
            <h2 className="sr-only">Hardware in Flow</h2>
            <StaggerBlurEffect
              height={42}
              className="text-white"
            >
              Hardware in Flow
            </StaggerBlurEffect>
           
          </div>

          
        </div>
      </div>

      {/* 3D Cover Flow Interactive Stage */}
      <div className="w-full h-[390px] sm:h-[460px] md:h-[500px]">
        <CoverFlow
          items={items}
          initialIndex={initialIndex}
          itemWidth={350}
          itemHeight={320}
          centerGap={255}
          stackSpacing={78}
          rotation={36}
          enableReflection
          enableAudio
          enableClickToSnap
          scrollMode="step"
          onIndexChange={setActiveIdx}
          onItemClick={(item) => {
            const entry = item as CoverFlowEntry
            if (entry.href) {
              sound.tap()
              router.push(entry.href)
            }
          }}
          renderImage={(imgProps) => {
            const isProduct = productImages.has(imgProps.src)
            return (
              <div
                className={cn(
                  'w-full h-full flex items-center justify-center overflow-hidden',
                  isProduct ? 'bg-white' : 'bg-neutral-900'
                )}
              >
                <Image
                  src={imgProps.src}
                  alt={imgProps.alt}
                  width={imgProps.width}
                  height={imgProps.height}
                  className={cn(
                    'w-full h-full select-none pointer-events-none',
                    isProduct ? 'object-contain scale-[1.22]' : 'object-cover'
                  )}
                  draggable={false}
                  sizes={imgProps.sizes}
                  priority={imgProps.priority}
                />
              </div>
            )
          }}
        />
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Section 3: Interactive Flagship Collection (Live Filter + Categories)      */
/* -------------------------------------------------------------------------- */
export function FeaturedProductsSection({
  products,
  categories,
  brands = [],
}: {
  products: Product[]
  categories: HomeCategory[]
  brands?: HomeBrand[]
}) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all')
  const filterTrackRef = useRef<HTMLDivElement>(null)
  const filterHoverIndicatorRef = useRef<HTMLSpanElement>(null)

  const filterCategories = useMemo(() => {
    const slugsInProducts = new Set(
      products.map((p) => p.category?.slug?.current).filter(Boolean)
    )
    return categories.filter((c) => slugsInProducts.has(c.slug.current)).slice(0, 5)
  }, [products, categories])

  useSharedHoverIndicator({
    containerRef: filterTrackRef,
    indicatorRef: filterHoverIndicatorRef,
    itemSelector: '[data-filter-pill]',
    enabled: filterCategories.length > 0,
    deps: [filterCategories.length, selectedSlug],
  })

  const filteredProducts = useMemo(() => {
    if (selectedSlug === 'all') return products
    return products.filter((p) => p.category?.slug?.current === selectedSlug)
  }, [products, selectedSlug])

  if (products.length === 0) return null

  return (
    <section className="py-12 sm:py-16 bg-[#fafaf9] font-switzer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 sm:mb-7">
          <div>
            <div className="flex items-baseline gap-2.5">
              <h2 className="type-h2 text-foreground">Featured Appliances</h2>
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                (<TextMorph>{filteredProducts.length}</TextMorph>)
              </span>
            </div>
            <p className="type-small-body-14 text-muted-foreground mt-1">
              Hold to add directly to cart or save favorites to your wishlist.
            </p>
          </div>

          <Link
            href="/products"
            onClick={() => sound.tap()}
            className="text-xs sm:text-sm font-medium text-foreground hover:text-muted-foreground inline-flex items-center gap-1 shrink-0 min-h-[44px]"
          >
            <span>View all products</span>
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
          </Link>
        </div>

        {filterCategories.length > 0 && (
          <div className="overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 mb-5 sm:mb-6">
            <div
              ref={filterTrackRef}
              className="relative inline-flex items-center gap-1 rounded-full bg-[#f5f3f0] p-1 border border-black/[0.04]"
            >
              <span
                ref={filterHoverIndicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 z-0 rounded-full bg-white/80 opacity-0 will-change-[transform,width,height]"
              />
              <button
                type="button"
                data-filter-pill
                data-active={selectedSlug === 'all' ? 'true' : undefined}
                onClick={() => {
                  sound.tap()
                  setSelectedSlug('all')
                }}
                className={`relative shrink-0 min-h-[34px] px-4 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none ${
                  selectedSlug === 'all'
                    ? 'z-[2] bg-[#27272a] text-[#f5f5f5] shadow-xs'
                    : 'z-[1] text-neutral-600 hover:text-black focus-visible:text-black [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent hover:bg-white/60'
                }`}
              >
                All
              </button>
              {filterCategories.map((cat) => {
                const active = selectedSlug === cat.slug.current
                return (
                  <button
                    key={cat._id}
                    type="button"
                    data-filter-pill
                    data-active={active ? 'true' : undefined}
                    onClick={() => {
                      sound.tap()
                      setSelectedSlug(cat.slug.current)
                    }}
                    className={`relative shrink-0 min-h-[34px] px-4 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none ${
                      active
                        ? 'z-[2] bg-[#27272a] text-[#f5f5f5] shadow-xs'
                        : 'z-[1] text-neutral-600 hover:text-black focus-visible:text-black [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent hover:bg-white/60'
                    }`}
                  >
                    {formatDisplayLabel(cat.name)}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredProducts.slice(0, 8).map((product, index) => (
            <ProductCard
              key={product._id}
              product={product}
              priority={index < 2}
            />
          ))}
        </div>

        {/* Category Pedestals */}
        {categories.length > 0 && (
          <div className="mt-12 sm:mt-14 pt-10 border-t border-black/[0.06]">
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h3 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
                  Shop by Category
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Essential appliances across every department.
                </p>
              </div>
              <Link
                href="/categories"
                onClick={() => sound.tap()}
                className="text-xs sm:text-sm font-medium text-foreground hover:text-muted-foreground inline-flex items-center gap-1 shrink-0 min-h-[44px]"
              >
                <span>All categories</span>
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
              </Link>
            </div>

            <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 md:overflow-visible">
              {categories.slice(0, 8).map((category) => {
                const imgUrl = category.image
                  ? getSanityImageUrl(category.image, { width: 640, quality: 85 })
                  : ''

                return (
                  <Link
                    key={category._id}
                    href={`/categories/${encodeURIComponent(category.slug.current)}`}
                    onClick={() => sound.tap()}
                    className="min-w-[72%] sm:min-w-[44%] md:min-w-0 snap-start group flex flex-col h-full bg-white p-3 sm:p-3.5"
                  >
                    <div className="relative aspect-[16/10] sm:aspect-[5/4] w-full rounded-[10px] bg-[#fafaf9] border border-black/[0.04] overflow-hidden shrink-0">
                      {imgUrl ? (
                        <Image
                          src={imgUrl}
                          alt={category.name}
                          fill
                          sizes="(max-width: 767px) 72vw, (max-width: 1023px) 50vw, 25vw"
                          className="object-contain mix-blend-multiply p-4 sm:p-5 scale-[1.05]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                          {category.name}
                        </div>
                      )}
                    </div>

                    <div className="pt-3.5 px-1.5 pb-1 flex-1 flex flex-col gap-2">
                      <h4 className="text-[16px] sm:text-[17px] font-medium leading-[1.4] tracking-[0.006em] text-neutral-950 truncate group-hover:text-neutral-700 transition-colors">
                        {formatDisplayLabel(category.name)}
                      </h4>
                      <p className="text-xs sm:text-[13px] tracking-[0.008em] text-neutral-500 line-clamp-2 leading-[1.6] min-h-[2.6rem]">
                        {category.description || `Browse ${formatDisplayLabel(category.name)} appliances`}
                      </p>
                      <div className="mt-auto pt-2">
                        <span className="inline-flex items-center gap-0.5 text-xs font-medium leading-tight whitespace-nowrap text-neutral-900">
                          <span className="relative inline-flex overflow-hidden">
                            <span className="transition-transform duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-full">
                              Browse category
                            </span>
                            <span
                              className="transition-transform duration-500 ease-out motion-reduce:transition-none absolute inset-0 translate-y-full [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0"
                              aria-hidden="true"
                            >
                              Browse category
                            </span>
                          </span>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            color="currentColor"
                            className="transition-transform duration-500 ease-out motion-reduce:transition-none shrink-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5"
                            strokeWidth="1.8"
                            stroke="currentColor"
                            aria-hidden="true"
                          >
                            <path
                              d="M9 17.3497C9 17.3497 15.9383 17.8924 16.9154 16.9154C17.8924 15.9383 17.3496 9 17.3496 9M16.5 16.5L6.5 6.5"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.8"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* Brand Pedestals */}
        {brands.length > 0 && (
          <div className="mt-12 sm:mt-14 pt-10 border-t border-black/[0.06]">
            <div className="flex items-end justify-between gap-4 mb-5">
              <div>
                <h3 className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
                  Shop by Brand
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Explore products from your favorite brands.
                </p>
              </div>
              <Link
                href="/brands"
                onClick={() => sound.tap()}
                className="text-xs sm:text-sm font-medium text-foreground hover:text-muted-foreground inline-flex items-center gap-1 shrink-0 min-h-[44px]"
              >
                <span>All brands</span>
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
              </Link>
            </div>

            <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 md:overflow-visible">
              {brands.slice(0, 8).map((brand) => {
                const logoUrl = brand.logo
                  ? getSanityImageUrl(brand.logo, { width: 500, fit: 'max', quality: 90 })
                  : ''

                return (
                  <Link
                    key={brand._id}
                    href={`/brands/${encodeURIComponent(brand.slug.current)}`}
                    onClick={() => sound.tap()}
                    className="min-w-[72%] sm:min-w-[44%] md:min-w-0 snap-start group flex flex-col h-full bg-white p-3 sm:p-3.5"
                  >
                    <div className="relative aspect-[16/10] sm:aspect-[5/4] w-full rounded-[10px] bg-[#fafaf9] border border-black/[0.04] overflow-hidden flex items-center justify-center p-7 sm:p-8 shrink-0">
                      {logoUrl ? (
                        <div className="relative w-full h-full">
                          <Image
                            src={logoUrl}
                            alt={brand.name}
                            fill
                            sizes="(max-width: 767px) 72vw, (max-width: 1023px) 50vw, 25vw"
                            className="object-contain mix-blend-multiply"
                          />
                        </div>
                      ) : (
                        <HugeiconsIcon icon={PackageIcon} className="size-10 text-neutral-300" />
                      )}
                    </div>

                    <div className="pt-3.5 px-1.5 pb-1 flex-1 flex flex-col gap-2">
                      <h4 className="text-[16px] sm:text-[17px] font-medium leading-[1.4] tracking-[0.006em] text-neutral-950 truncate group-hover:text-neutral-700 transition-colors">
                        {formatDisplayLabel(brand.name)}
                      </h4>
                      <p className="text-xs sm:text-[13px] tracking-[0.008em] text-neutral-500 line-clamp-2 leading-[1.6] min-h-[2.6rem]">
                        {brand.description || `Explore ${formatDisplayLabel(brand.name)} home appliances`}
                      </p>
                      <div className="mt-auto pt-2">
                        <span className="inline-flex items-center gap-0.5 text-xs font-medium leading-tight whitespace-nowrap text-neutral-900">
                          <span className="relative inline-flex overflow-hidden">
                            <span className="transition-transform duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-full">
                              Explore appliances
                            </span>
                            <span
                              className="transition-transform duration-500 ease-out motion-reduce:transition-none absolute inset-0 translate-y-full [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0"
                              aria-hidden="true"
                            >
                              Explore appliances
                            </span>
                          </span>
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            color="currentColor"
                            className="transition-transform duration-500 ease-out motion-reduce:transition-none shrink-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5"
                            strokeWidth="1.8"
                            stroke="currentColor"
                            aria-hidden="true"
                          >
                            <path
                              d="M9 17.3497C9 17.3497 15.9383 17.8924 16.9154 16.9154C17.8924 15.9383 17.3496 9 17.3496 9M16.5 16.5L6.5 6.5"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="1.8"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Section 4: Grainient-Style 3-Card Bento (AnimatedList + Full World DotMap) */
/* -------------------------------------------------------------------------- */
export function ConciergeNetworkSection({ products }: { products: Product[] }) {
  const previewProducts = products
    .filter((p) => Boolean(p.shopifyProduct?.store?.previewImageUrl))
    .slice(0, 2)

  return (
    <section className="py-12 sm:py-16 bg-[#fafaf9] border-t border-black/[0.06] font-switzer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {/* ---------------------------------------------------------------- */}
          {/* Card 1 (Left): ThreadHome Storefront Highlights Stack            */}
          {/* ---------------------------------------------------------------- */}
          <div className="w-full max-w-[440px] mx-auto lg:max-w-none rounded-[28px] bg-[#f6f6f7] border border-black/[0.05] p-5 sm:p-6 flex flex-col justify-between shadow-[0_20px_50px_-28px_rgba(0,0,0,0.12)]">
            <div>
              <div className="flex items-center justify-between">
                <Link
                  href="/products"
                  aria-label="Explore products"
                  className="size-8 rounded-full bg-white border border-black/[0.06] flex items-center justify-center text-neutral-800 hover:bg-neutral-50 transition-colors shadow-2xs"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
                </Link>
                <Link
                  href="/directory"
                  onClick={() => sound.tap()}
                  aria-label="Open store directory"
                  className="size-8 rounded-full bg-white border border-black/[0.06] flex items-center justify-center gap-0.5 text-neutral-700 hover:bg-neutral-50 transition-colors shadow-2xs"
                >
                  <span className="size-1 rounded-full bg-current" />
                  <span className="size-1 rounded-full bg-current" />
                  <span className="size-1 rounded-full bg-current" />
                </Link>
              </div>

              <div className="mt-5">
                <h2 className="text-[22px] sm:text-[24px] font-medium tracking-[-0.025em] leading-[1.15] text-neutral-950">
                  Find your next
                  <br />
                  home centerpiece
                </h2>
                <p className="text-xs text-neutral-500 mt-1.5">
                  Pure engineering. A lot of calm.
                </p>
              </div>

              <div className="mt-5 space-y-3">
                {/* Sub-card 1 */}
                <Link
                  href="/products"
                  onClick={() => sound.tap()}
                  className="relative overflow-hidden rounded-[20px] bg-white border border-black/[0.05] p-4 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.08)] flex items-center justify-between gap-2 group hover:border-black/[0.12] transition-colors"
                >
                  <div className="relative z-10 min-w-0 pr-16">
                    <div className="relative size-9 rounded-[11px] overflow-hidden shadow-xs mb-2.5 border border-black/[0.06]">
                      <Image
                        src="/grainient/opal.png"
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <h3 className="text-sm font-medium text-neutral-950">
                      Textured Hardware
                    </h3>
                    <p className="text-[11px] text-neutral-500 leading-snug mt-0.5">
                      Anti-glare 4K panels &amp; quiet inverter cooling.
                    </p>
                  </div>
                  <div aria-hidden="true" className="pointer-events-none">
                    <span className="absolute -top-2 right-5 size-8 rounded-full overflow-hidden shadow-xs opacity-90">
                      <Image src="/grainient/opal.png" alt="" fill sizes="32px" className="object-cover" />
                    </span>
                    <span className="absolute top-7 right-2 size-7 rounded-full overflow-hidden shadow-sm">
                      <Image src="/grainient/temporal-1.png" alt="" fill sizes="28px" className="object-cover" />
                    </span>
                    <span className="absolute -bottom-3 right-6 size-10 rounded-full overflow-hidden opacity-85">
                      <Image src="/grainient/liquid-glass.png" alt="" fill sizes="40px" className="object-cover" />
                    </span>
                  </div>
                </Link>

                {/* Sub-card 2 */}
                <Link
                  href="/categories"
                  onClick={() => sound.tap()}
                  className="relative overflow-hidden rounded-[20px] bg-white border border-black/[0.05] p-4 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.08)] flex items-center justify-between gap-2 group hover:border-black/[0.12] transition-colors"
                >
                  <div className="relative z-10 min-w-0 pr-16">
                    <div className="relative size-9 rounded-[11px] overflow-hidden shadow-xs mb-2.5 border border-black/[0.06]">
                      <Image
                        src="/grainient/liquid-glass.png"
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <h3 className="text-sm font-medium text-neutral-950">
                      Architectural Categories
                    </h3>
                    <p className="text-[11px] text-neutral-500 leading-snug mt-0.5">
                      Displays, cooling &amp; laundry matched to your floorplan.
                    </p>
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 inset-y-0 w-24 [mask-image:linear-gradient(to_left,black_35%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_left,black_35%,transparent_100%)]"
                  >
                    <Image
                      src="/grainient/liquid-glass.png"
                      alt=""
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                </Link>

                {/* Sub-card 3 */}
                <div className="rounded-[20px] bg-white border border-black/[0.05] p-4 shadow-[0_6px_20px_-10px_rgba(0,0,0,0.08)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="relative size-9 rounded-[11px] overflow-hidden shadow-xs mb-2.5 border border-black/[0.06]">
                      <Image
                        src="/grainient/waveform.png"
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <h3 className="text-sm font-medium text-neutral-950">
                      Specs &amp; GST Ready
                    </h3>
                    <p className="text-[11px] text-neutral-500 leading-snug mt-0.5">
                      2-year warranty &amp; GST billing.
                    </p>
                  </div>
                  <Link
                    href="/about#warranty"
                    onClick={() => sound.tap()}
                    className="shrink-0 min-h-[34px] rounded-full bg-[#f5f3f0] hover:bg-[#e8e5df] border border-black/[0.05] px-3.5 py-1.5 text-xs font-medium text-neutral-900 inline-flex items-center transition-colors"
                  >
                    View Care
                  </Link>
                </div>
              </div>
            </div>

            <Link
              href="/products"
              onClick={() => sound.tap()}
              className="mt-5 h-11 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] text-xs sm:text-sm font-medium flex items-center justify-center transition-colors active:scale-[0.98]"
            >
              Explore ThreadHome
            </Link>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* Card 2 (Middle): Sleek Obscura Grainient + AnimatedList Stack    */}
          {/* ---------------------------------------------------------------- */}
          <div className="w-full max-w-[440px] mx-auto lg:max-w-none rounded-[28px] bg-[#27272a] border border-black/[0.1] overflow-hidden relative flex flex-col justify-between text-white p-5 sm:p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.28)]">
            <Image
              src="/grainient/obscura.png"
              alt=""
              fill
              sizes="(max-width: 1023px) 440px, 33vw"
              className="object-cover opacity-75 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#27272a]/70 via-[#27272a]/45 to-[#27272a]/90"
            />

            {/* Header */}
            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-[11px] font-medium text-white/90">
                  <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  <span>Live Fulfillment</span>
                </div>
                <Link
                  href="/orders"
                  onClick={() => sound.tap()}
                  className="text-[11px] font-medium text-white/70 hover:text-white transition-colors"
                >
                  Orders
                </Link>
              </div>

              <h2 className="mt-4 text-[22px] sm:text-[24px] font-medium tracking-[-0.025em] leading-[1.15] text-white">
                Every milestone synced,
                <br />
                from dispatch to care
              </h2>
              <p className="text-xs text-white/65 mt-1.5">
                Insured routing, GST billing &amp; 2-year manuals.
              </p>
            </div>

            {/* Centerpiece: AnimatedList Masked Stage */}
            <div className="relative z-10 my-4 h-[290px] sm:h-[310px] w-full overflow-hidden [mask-image:linear-gradient(to_bottom,transparent_0%,black_16%,black_84%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,black_16%,black_84%,transparent_100%)]">
              <AnimatedList
                stackGap={18}
                columnGap={72}
                scaleFactor={0.04}
                scrollDownDuration={4.8}
                formationDuration={0.9}
              >
                {LIVE_CARE_FEED.map((item) => (
                  <div
                    key={item.title}
                    className="w-full max-w-[310px] rounded-[16px] bg-white/[0.11] backdrop-blur-xl border border-white/[0.16] px-3.5 py-2.5 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] flex items-center gap-3"
                  >
                    <div className="relative size-9 rounded-[10px] overflow-hidden shrink-0 border border-white/15 flex items-center justify-center">
                      <Image
                        src={item.thumb}
                        alt=""
                        fill
                        sizes="36px"
                        className="object-cover"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-black/25"
                      />
                      <HugeiconsIcon
                        icon={item.icon}
                        className="relative z-10 size-4 text-white"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-white truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-white/55 tabular-nums shrink-0">
                          {item.time}
                        </span>
                      </div>
                      <p className="text-[11px] text-white/70 truncate mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                ))}
              </AnimatedList>
            </div>

            {/* Bottom CTA */}
            <div className="relative z-10">
              <Link
                href="/orders"
                onClick={() => sound.tap()}
                className="h-11 rounded-full bg-white hover:bg-neutral-100 text-neutral-950 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
              >
                <span>Track Orders &amp; Manuals</span>
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
              </Link>
            </div>
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* Card 3 (Right): Full Width & Height World DotMap + Preview Cards */}
          {/* ---------------------------------------------------------------- */}
          <div className="w-full max-w-[440px] mx-auto lg:max-w-none rounded-[28px] bg-[#f6f6f7] border border-black/[0.05] p-5 sm:p-6 flex flex-col justify-between shadow-[0_20px_50px_-28px_rgba(0,0,0,0.12)] overflow-hidden">
            {/* Top Bar + Headline */}
            <div className="relative z-20">
              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/about#support"
                  aria-label="Worldwide hubs"
                  className="size-8 rounded-full bg-white border border-black/[0.06] flex items-center justify-center text-neutral-800 hover:bg-neutral-50 transition-colors shadow-2xs shrink-0"
                >
                  <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
                </Link>
                <div className="rounded-full bg-white border border-black/[0.06] px-3 py-1.5 inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-neutral-800 shadow-2xs">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} className="size-3.5 text-emerald-500 shrink-0" />
                  <span>Worldwide hubs active</span>
                </div>
                <span className="size-8 shrink-0" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-[22px] sm:text-[24px] font-medium tracking-[-0.025em] leading-[1.15] text-neutral-950">
                Your next calm
                <br />
                home starts here...
              </h2>
            </div>

            {/* Full-Width & Full-Height World DotMap Stage with Overlaid Product Tiles */}
            <div className="relative -mx-5 sm:-mx-6 my-3 flex-1 min-h-[260px] sm:min-h-[290px] overflow-hidden flex items-center justify-center">
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-full origin-[52%_48%] scale-[1.85] sm:scale-[2.05] opacity-90">
                  <DotMap
                    markers={GLOBAL_HUBS}
                    arcs={GLOBAL_ARCS}
                    accent="blue"
                    color="grey"
                    columns={140}
                    shape="square"
                    className="w-full h-auto"
                  />
                </div>
              </div>

              {/* Subtle top/bottom blends into #f6f6f7 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-8 z-[4] bg-gradient-to-b from-[#f6f6f7] to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-8 z-[4] bg-gradient-to-t from-[#f6f6f7] to-transparent"
              />

              {/* Overlaid Dual Product + Grainient Temporal Cards */}
              <div className="relative z-10 w-full px-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-2 -inset-y-6 -z-10 rounded-full backdrop-blur-[8px] bg-[radial-gradient(ellipse_at_center,rgba(246,246,247,0.94)_35%,rgba(246,246,247,0.6)_68%,transparent_95%)] [mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_95%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black_48%,transparent_95%)]"
                />
                <div className="grid grid-cols-2 gap-3">
                  {(previewProducts.length >= 2 ? previewProducts : [null, null]).map((prod, idx) => {
                    const bgImg = idx === 0 ? '/grainient/temporal-1.png' : '/grainient/temporal-2.png'
                    const tiltClass = idx === 0 ? '-rotate-2' : 'rotate-2'
                    const title = prod?.title || (idx === 0 ? 'Samsung QN70F 4K' : 'LG Door Cooling+')
                    const href = prod?.slug?.current
                      ? `/products/${encodeURIComponent(prod.slug.current)}`
                      : '/products'
                    const img = prod?.shopifyProduct?.store?.previewImageUrl

                    return (
                      <Link
                        key={prod?._id || idx}
                        href={href}
                        onClick={() => sound.tap()}
                        className={cn(
                          'relative overflow-hidden rounded-[16px] p-2.5 h-24 sm:h-28 flex flex-col justify-between shadow-lg transition-transform hover:scale-[1.03] bg-neutral-900',
                          tiltClass
                        )}
                      >
                        <Image
                          src={bgImg}
                          alt=""
                          fill
                          sizes="180px"
                          className="object-cover"
                        />
                        <div className="relative z-10 flex justify-end">
                          <span className="rounded-full bg-white/90 text-neutral-900 px-2 py-0.5 text-[9px] font-medium">
                            {idx === 0 ? '4K QLED' : 'INVERTER'}
                          </span>
                        </div>
                        {img && (
                          <div className="relative z-10 h-12 w-full rounded-[10px] bg-white/92 p-1 overflow-hidden">
                            <Image
                              src={img}
                              alt={title}
                              fill
                              sizes="140px"
                              className="object-contain p-1"
                            />
                          </div>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Action Stack */}
            <div className="relative z-20">
              <p className="text-center text-[11px] text-neutral-500 mb-3.5">
                Made to become your calm everyday ritual
              </p>
              <Link
                href="/products"
                onClick={() => sound.tap()}
                className="h-11 rounded-full bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
              >
                <span>Browse full catalog</span>
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
              </Link>
              <div className="mt-2.5 text-center">
                <Link
                  href="/about#support"
                  onClick={() => sound.tap()}
                  className="text-xs font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
                >
                  View support network
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Section 5: Floating Obsidian Brand Partners & Standards Band               */
/* -------------------------------------------------------------------------- */
export function BrandsAssuranceSection({ brands }: { brands: HomeBrand[] }) {
  return (
    <section className="py-10 sm:py-14 bg-[#fafaf9] font-switzer">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="rounded-[24px] sm:rounded-[34px] bg-[#27272a] text-white px-4 py-7 sm:px-10 sm:py-12 overflow-hidden">
          {brands.length > 0 && (
            <div className="pb-8 sm:pb-10 border-b border-white/[0.08]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-medium tracking-tight">
                    Flagship Brand Partners
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-400 mt-1">
                    Authentic hardware sourced with official warranty coverage.
                  </p>
                </div>
                <Link
                  href="/brands"
                  onClick={() => sound.tap()}
                  className="text-xs sm:text-sm font-medium text-neutral-300 hover:text-white inline-flex items-center gap-1 shrink-0 min-h-[44px]"
                >
                  <span>All brands</span>
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {brands.slice(0, 6).map((brand) => {
                  const logoUrl = brand.logo
                    ? getSanityImageUrl(brand.logo, { width: 280, fit: 'max', quality: 90 })
                    : ''

                  return (
                    <Link
                      key={brand._id}
                      href={`/brands/${encodeURIComponent(brand.slug.current)}`}
                      onClick={() => sound.tap()}
                      className="h-16 sm:h-22 rounded-[14px] bg-white hover:bg-neutral-100 px-4 flex items-center justify-center transition-colors"
                    >
                      {logoUrl ? (
                        <div className="relative w-24 h-10">
                          <Image
                            src={logoUrl}
                            alt={brand.name}
                            fill
                            sizes="120px"
                            className="object-contain"
                          />
                        </div>
                      ) : (
                        <span className="text-sm font-medium text-neutral-950 capitalize">
                          {brand.name}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 pt-7 sm:pt-9">
            {ASSURANCE_PILLARS.map((pillar) => (
              <div key={pillar.title} className="flex items-start gap-3.5">
                <div className="size-9 rounded-[10px] bg-white/[0.08] border border-white/[0.1] flex items-center justify-center text-white shrink-0">
                  <HugeiconsIcon icon={pillar.icon} className="size-4.5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-medium text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Section 6: Verified Proof & Customer Stories (NumberTicker + Editorial)    */
/* -------------------------------------------------------------------------- */
export function ReviewsProofSection() {
  return (
    <section className="py-10 sm:py-16 bg-[#fafaf9] border-t border-black/[0.06] font-switzer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-9">
          <div>
            <h2 className="type-h2 text-foreground">
              Trusted Across Indian Homes
            </h2>
            <p className="type-small-body-14 text-muted-foreground mt-1 max-w-xl">
              Live delivery benchmarks and homeowner notes across flagship televisions, cooling, and laundry.
            </p>
          </div>
          <Link
            href="/products"
            onClick={() => sound.tap()}
            className="text-xs sm:text-sm font-medium text-foreground hover:text-muted-foreground inline-flex items-center gap-1 shrink-0 min-h-[44px]"
          >
            <span>Explore verified models</span>
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
          </Link>
        </div>

        {/* Animated NumberTicker Metrics Grid — 2x2 mobile, 4-col desktop */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7 sm:mb-10">
          {PROOF_METRICS.map((metric, idx) => (
            <div
              key={metric.label}
              className="rounded-[16px] sm:rounded-[18px] bg-[#f5f3f0] border border-black/[0.04] p-4 sm:p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <NumberTicker
                  end={metric.end}
                  decimals={metric.decimals}
                  suffix={metric.suffix}
                  locale={metric.locale}
                  duration={1.8}
                  className="text-2xl sm:text-3xl lg:text-4xl font-medium tracking-tight text-foreground tabular-nums"
                />
                {idx === 0 && (
                  <HugeiconsIcon
                    icon={StarIcon}
                    className="size-4.5 sm:size-5 fill-[#f5b400] text-[#f5b400] shrink-0"
                  />
                )}
              </div>
              <div className="mt-2.5 sm:mt-3">
                <div className="text-xs sm:text-sm font-medium text-foreground">
                  {metric.label}
                </div>
                <div className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 leading-snug">
                  {metric.detail}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Homeowner Testimonials — horizontal snap rail on mobile, 3-col grid on md+ */}
        <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-5 md:overflow-visible">
          {HOME_REVIEWS.map((review) => (
            <article
              key={`${review.name}-${review.city}`}
              className="min-w-[82%] sm:min-w-[56%] md:min-w-0 snap-start rounded-[18px] bg-[#fafaf9] border border-black/[0.06] p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="flex items-center gap-0.5" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <HugeiconsIcon
                        key={starIdx}
                        icon={StarIcon}
                        className="size-3.5 fill-[#f5b400] text-[#f5b400]"
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white border border-black/[0.06] px-2.5 py-0.5 text-[11px] font-medium text-neutral-700">
                    <HugeiconsIcon
                      icon={CheckmarkBadge01Icon}
                      className="size-3.5 text-[#2563eb]"
                    />
                    Verified
                  </span>
                </div>

                <p className="text-[13.5px] sm:text-sm text-foreground leading-relaxed">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>

              <div className="pt-4 border-t border-black/[0.06] flex items-center gap-3">
                <div className="size-9 rounded-full bg-[#27272a] text-[#f5f5f5] text-xs font-medium flex items-center justify-center shrink-0">
                  {review.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">
                    {review.name}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      · {review.city}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {review.product}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Storefront Pulse Bento — ShadcnSpace Card 03, Card 04 & Card 05             */
/* -------------------------------------------------------------------------- */
export function StorefrontPulseSection({ products }: { products: Product[] }) {
  return (
    <section className="py-10 sm:py-14 bg-[#f5f3f0] border-t border-black/[0.06] font-switzer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6 sm:mb-8">
          <div>
            <h2 className="type-h2 text-foreground">
              Performance &amp; Flagship Highlights
            </h2>
            <p className="type-small-body-14 text-muted-foreground mt-1">
              Live hardware demand, nationwide fulfillment volume, and energy standards.
            </p>
          </div>
          <Link
            href="/products"
            onClick={() => sound.tap()}
            className="text-xs sm:text-sm font-medium text-foreground hover:text-muted-foreground inline-flex items-center gap-1 shrink-0 min-h-[44px]"
          >
            <span>Explore catalog</span>
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
          <Card03 products={products} />
          <Card04 />
          <div className="md:col-span-2 lg:col-span-1">
            <Card05 />
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* Interactive Showcase Pointer — Quick-Shop Product Card + Spec Walkthrough  */
/* -------------------------------------------------------------------------- */
export function InteractiveShowcaseSection({ products }: { products: Product[] }) {
  const [liked, setLiked] = useState(false)
  const [inCart, setInCart] = useState(false)

  const featured =
    products.find((p) => Boolean(p.shopifyProduct?.store?.previewImageUrl)) ?? products[0]
  const title = featured?.title || '1.38 m (55) Neo QLED QN70F 4K Smart TV'
  const brandName = featured?.brand?.name || featured?.shopifyProduct?.store?.vendor || 'Samsung'
  const rawPrice =
    featured?.shopifyProduct?.store?.variants?.[0]?.store?.price ??
    featured?.shopifyProduct?.store?.priceRange?.minVariantPrice ??
    91150
  const imageUrl =
    featured?.shopifyProduct?.store?.previewImageUrl ||
    'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp'

  return (
    <section className="py-12 sm:py-16 bg-[#fafaf9] border-t border-black/[0.06] font-switzer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5">
            <h2 className="type-h2 text-foreground">
              Designed for effortless selection
            </h2>
            <p className="type-body text-muted-foreground mt-3 max-w-md">
              Inspect hardware specifications, save favorites in one tap, and dispatch straight to cart — whether on mobile or desktop.
            </p>

            {/* Live Preview State Readout */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  liked
                    ? 'bg-[#27272a] text-[#f5f5f5] border-[#27272a]'
                    : 'bg-[#f5f3f0] text-neutral-700 border-black/[0.05]'
                )}
              >
                <HugeiconsIcon
                  icon={FavouriteIcon}
                  size={13}
                  className={liked ? 'fill-[#e11d48] text-[#e11d48]' : 'text-neutral-600'}
                />
                <span>{liked ? 'Saved to Wishlist' : 'Wishlist Ready'}</span>
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  inCart
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-[#f5f3f0] text-neutral-700 border-black/[0.05]'
                )}
              >
                <Trolley01DuotoneIcon
                  size={13}
                  primaryColor={inCart ? '#ffffff' : '#404040'}
                  secondaryColor={inCart ? 'rgba(255,255,255,0.7)' : 'rgba(64,64,64,0.5)'}
                />
                <span>{inCart ? 'Added to Cart' : '1-Tap Cart Dispatch'}</span>
              </span>
            </div>

            <div className="mt-7">
              <Link
                href="/products"
                onClick={() => sound.tap()}
                className="min-h-[44px] rounded-[10px] bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] px-5 py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
              >
                <span>Try on All Products</span>
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
              </Link>
            </div>
          </div>

          {/* Right ShowcasePointer Interactive Stage */}
          <div className="lg:col-span-7 w-full">
            <ShowcasePointer
              loop
              loopDelay={1400}
              cursorSize={0.92}
              idleDrift={1.5}
              labelLag={0.35}
              onCursorPress={({ target }) => {
                if (target.closest('#showcase-wishlist-btn')) setLiked(true)
                if (target.closest('#showcase-cart-btn')) setInCart(true)
              }}
              onCycle={() => {
                setLiked(false)
                setInCart(false)
              }}
              cursors={[
                {
                  id: 'shopper',
                  name: 'Aarav',
                  color: '#0d99ff',
                  script: [
                    { action: 'hover', target: '#showcase-wishlist-btn' },
                    { action: 'click', target: '#showcase-wishlist-btn' },
                    { action: 'say', text: 'Saved!', duration: 1100 },
                    { action: 'hover', target: '#showcase-cart-btn' },
                    { action: 'click', target: '#showcase-cart-btn' },
                    { action: 'say', text: 'Added to cart', duration: 1500 },
                    { action: 'wait', duration: 1500 },
                  ],
                },
                {
                  id: 'spec',
                  name: 'Diya',
                  color: '#f24e9c',
                  script: [
                    { action: 'wait', duration: 600 },
                    { action: 'select', target: '#showcase-spec-copy', start: 0, end: 27 },
                    { action: 'say', text: '120Hz Anti-Glare', duration: 1400 },
                    { action: 'wait', duration: 2200 },
                  ],
                },
              ]}
              className="w-full min-h-[420px] sm:min-h-[410px] rounded-[24px] bg-[#f5f3f0] border border-black/[0.06] p-4 sm:p-6 flex items-center"
            >
              <div className="w-full grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                {/* Spec Highlight Copy Card */}
                <div className="sm:col-span-5 rounded-[18px] bg-white border border-black/[0.06] p-4 sm:p-5 space-y-2.5">
                  <div className="text-[11px] font-medium text-neutral-500 uppercase tracking-wide">
                    Key Specification
                  </div>
                  <p
                    id="showcase-spec-copy"
                    className="text-sm sm:text-[15px] font-medium text-foreground leading-relaxed"
                  >
                    Neo QLED 4K anti-glare panel with 120Hz motion clarity, GST invoice, and 2-year cover.
                  </p>
                  <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between text-xs text-muted-foreground">
                    <span>Dispatch</span>
                    <span className="font-medium text-foreground">2–4 Days</span>
                  </div>
                </div>

                {/* Preview Appliance Card */}
                <div className="sm:col-span-7 flex justify-center">
                  <div className="w-full max-w-[285px] rounded-[20px] bg-white border border-black/[0.07] p-3 shadow-xs">
                    <div className="relative aspect-[4/3] w-full rounded-[14px] bg-white border border-black/[0.05] overflow-hidden">
                      <button
                        id="showcase-wishlist-btn"
                        type="button"
                        onClick={() => setLiked((prev) => !prev)}
                        aria-label="Preview save to wishlist"
                        className={cn(
                          'absolute top-2.5 right-2.5 z-10 size-9 rounded-full border flex items-center justify-center transition-[transform,background-color,border-color] duration-150 cursor-pointer data-[cursor-hover]:border-[#27272a] data-[cursor-hover]:scale-105 data-[cursor-press]:scale-90 bg-white/95 border-black/[0.08] text-neutral-700'
                        )}
                      >
                        <HugeiconsIcon
                          icon={FavouriteIcon}
                          size={16}
                          className={liked ? 'fill-[#e11d48] text-[#e11d48]' : ''}
                        />
                      </button>

                      <Image
                        src={imageUrl}
                        alt={title}
                        fill
                        sizes="285px"
                        className="object-contain p-4 select-none pointer-events-none"
                      />
                    </div>

                    <div className="pt-3 px-1">
                      <p className="text-[11px] font-medium text-muted-foreground capitalize truncate">
                        {brandName}
                      </p>
                      <h3 className="text-sm font-medium text-foreground line-clamp-1 mt-0.5">
                        {title}
                      </h3>

                      <div className="mt-3 pt-2.5 border-t border-black/[0.06] flex items-center justify-between gap-2">
                        <span className="text-base font-medium text-foreground tabular-nums">
                          ₹{rawPrice.toLocaleString('en-IN')}
                        </span>

                        <button
                          id="showcase-cart-btn"
                          type="button"
                          onClick={() => setInCart((prev) => !prev)}
                          aria-label="Preview add to cart"
                          className={cn(
                            'h-9 px-3 rounded-[11px] text-xs font-medium inline-flex items-center gap-1.5 transition-[transform,background-color] duration-150 cursor-pointer data-[cursor-hover]:brightness-110 data-[cursor-press]:scale-95',
                            inCart
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#27272a] text-[#f5f5f5]'
                          )}
                        >
                          <Trolley01DuotoneIcon
                            size={15}
                            primaryColor="#ffffff"
                            secondaryColor="rgba(255,255,255,0.65)"
                            strokeWidth={2}
                          />
                          <span>{inCart ? 'In Cart' : 'Add'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </ShowcasePointer>
          </div>
        </div>
      </div>
    </section>
  )
}

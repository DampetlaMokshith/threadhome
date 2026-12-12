'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Search01Icon,
  Cancel01Icon,
  PackageIcon,
  ArrowRight01Icon,
} from '@hugeicons/core-free-icons'
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'
import { fetchSanity } from '@/sanity/lib/fetch'
import { AppTooltip } from '@/components/ui/tooltip'

interface SearchProduct {
  _id: string
  title: string
  slug: { current: string }
  shortDescription?: string
  brand?: { name: string }
  category?: { name: string; slug?: { current: string } }
  shopifyProduct?: {
    store?: {
      previewImageUrl?: string
      priceRange?: {
        minVariantPrice?: number
      }
    }
    mainImage?: {
      src?: string
    }
  }
}

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Fallback browse items aligned to real Sanity category slugs & /search queries
const DEFAULT_BROWSE_ITEMS = [
  { name: 'TVs & Audio', slug: 'television', query: 'tv' },
  { name: 'Washing Machines', slug: 'washing-machine', query: 'washing machine' },
  { name: 'Refrigerators', slug: 'refrigerator', query: 'refrigerator' },
  { name: 'Air Conditioners', slug: '', query: 'air conditioner' },
  { name: 'Kitchen Appliances', slug: '', query: 'kitchen' },
  { name: 'All Products', slug: '', query: '' },
]

interface BrowseItem {
  name: string
  slug: string
  query: string
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([])
  const [newestProducts, setNewestProducts] = useState<SearchProduct[]>([])
  const [browseItems, setBrowseItems] = useState<BrowseItem[]>(DEFAULT_BROWSE_ITEMS)
  const [isLoadingNewest, setIsLoadingNewest] = useState(true)
  const [isSearching, setIsSearching] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const router = useRouter()
  const panelRef = useRef<HTMLDivElement>(null)
  const resultRefs = useRef<Array<HTMLButtonElement | null>>([])

  // Fetch newest live products & real categories from Sanity on first open
  useEffect(() => {
    if (!open) return
    if (newestProducts.length > 0) return

    const loadNewest = async () => {
      setIsLoadingNewest(true)
      try {
        const productsQuery = `
          *[_type == "productContent" && isActive == true] | order(publishedAt desc, _createdAt desc)[0...5] {
            _id,
            "title": coalesce(customTitle, shopifyProduct->store.title, shopifyProduct->title, title),
            slug,
            shortDescription,
            brand->{ name },
            category->{ name, slug },
            shopifyProduct->{
              store {
                previewImageUrl,
                priceRange { minVariantPrice }
              },
              "mainImage": images[0]{ src }
            }
          }
        `
        const categoriesQuery = `
          *[_type == "category"] | order(displayOrder asc, name asc)[0...8] {
            name,
            "slug": slug.current
          }
        `
        const [liveProducts, liveCategories] = await Promise.all([
          fetchSanity<SearchProduct[]>(productsQuery),
          fetchSanity<Array<{ name: string; slug?: string }>>(categoriesQuery).catch(() => []),
        ])
        if (liveProducts && liveProducts.length > 0) {
          setNewestProducts(liveProducts)
        }
        if (liveCategories && liveCategories.length > 0) {
          const validCats: BrowseItem[] = liveCategories
            .filter((c) => c.name && c.slug)
            .map((c) => ({ name: c.name.trim(), slug: c.slug!, query: '' }))
          if (validCats.length > 0) {
            setBrowseItems([...validCats, { name: 'All Products', slug: '', query: '' }])
          }
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') console.error('Failed to load newest products:', err)
      } finally {
        setIsLoadingNewest(false)
      }
    }

    loadNewest()
  }, [open, newestProducts.length])

  // Live search query
  const performSearch = useCallback(async (query: string) => {
    const trimmed = query.trim()
    if (!trimmed) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    try {
      const groqQuery = `
        *[_type == "productContent" && isActive == true && (
          title match $searchPattern ||
          customTitle match $searchPattern ||
          shortDescription match $searchPattern ||
          shopifyProduct->store.title match $searchPattern ||
          brand->name match $searchPattern ||
          category->name match $searchPattern ||
          tags[] match $searchPattern
        )] | order(isFeatured desc, publishedAt desc)[0...8] {
          _id,
          "title": coalesce(customTitle, shopifyProduct->store.title, shopifyProduct->title),
          slug,
          shortDescription,
          brand->{ name },
          category->{ name, slug },
          shopifyProduct->{
            store {
              previewImageUrl,
              priceRange { minVariantPrice }
            },
            "mainImage": images[0]{ src }
          }
        }
      `
      const results = await fetchSanity<SearchProduct[]>(groqQuery, {
        searchPattern: `*${trimmed}*`,
      })
      setSearchResults(results || [])
      setSelectedIndex(0)
    } catch {
      setSearchResults([])
      setSelectedIndex(0)
    } finally {
      setIsSearching(false)
    }
  }, [])

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      setSelectedIndex(0)
      setIsSearching(false)
      return
    }

    const timer = setTimeout(() => {
      performSearch(searchQuery)
    }, 220)

    return () => clearTimeout(timer)
  }, [searchQuery, performSearch])

  const trimmedQuery = searchQuery.trim()
  const hasSearchQuery = trimmedQuery.length > 0
  // Results + 1 trailing "View all search results" option when query is active
  const totalSelectable = hasSearchQuery ? searchResults.length + 1 : 0

  const handleProductClick = useCallback((slug?: { current: string }) => {
    if (!slug?.current) return
    onOpenChange(false)
    router.push(`/products/${slug.current}`)
  }, [onOpenChange, router])

  const handleViewAllSearch = useCallback(() => {
    if (!trimmedQuery) return
    onOpenChange(false)
    router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`)
  }, [onOpenChange, router, trimmedQuery])

  // Keyboard navigation: Escape, ArrowDown, ArrowUp, Enter
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onOpenChange(false)
        return
      }

      if (!hasSearchQuery || totalSelectable === 0) return

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((prev) => {
          const next = (prev + 1) % totalSelectable
          resultRefs.current[next]?.scrollIntoView({ block: 'nearest' })
          return next
        })
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((prev) => {
          const next = (prev - 1 + totalSelectable) % totalSelectable
          resultRefs.current[next]?.scrollIntoView({ block: 'nearest' })
          return next
        })
      } else if (e.key === 'Enter') {
        // Only intercept Enter when search input is focused or inside panel
        if (panelRef.current?.contains(document.activeElement)) {
          e.preventDefault()
          const targetProduct = searchResults[selectedIndex]
          if (targetProduct?.slug?.current) {
            handleProductClick(targetProduct.slug)
          } else {
            handleViewAllSearch()
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    open,
    onOpenChange,
    hasSearchQuery,
    totalSelectable,
    searchResults,
    selectedIndex,
    handleProductClick,
    handleViewAllSearch,
  ])

  // Reset state on close after exit animation completes to prevent content jump
  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        setSearchQuery('')
        setSearchResults([])
        setSelectedIndex(0)
      }, 260)
      return () => clearTimeout(timer)
    }
  }, [open])

  const handleCategoryClick = (cat: BrowseItem) => {
    onOpenChange(false)
    if (cat.slug) {
      router.push(`/categories/${encodeURIComponent(cat.slug)}`)
      return
    }
    if (cat.query) {
      router.push(`/search?q=${encodeURIComponent(cat.query)}`)
      return
    }
    router.push('/products')
  }

  /** Translate vertical mouse-wheel scrolling into smooth horizontal scrolling on desktop rails. */
  const handleHorizontalWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    if (el.scrollWidth <= el.clientWidth) return
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY
    }
  }

  const getProductImage = (product: SearchProduct) => {
    return (
      product.shopifyProduct?.store?.previewImageUrl ||
      product.shopifyProduct?.mainImage?.src ||
      '/placeholder.png'
    )
  }

  const getProductPrice = (product: SearchProduct) => {
    const price = product.shopifyProduct?.store?.priceRange?.minVariantPrice
    return price ? `₹${price.toLocaleString('en-IN')}` : null
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 w-screen h-screen z-[100] flex justify-center items-start pt-2 sm:pt-3 px-3 sm:px-4 font-switzer select-none">
          {/* Backdrop Layer with subtle fade (CueDesign .sv-layer) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 w-screen h-screen bg-black/25 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Floating Panel (CueDesign .sv-panel Replica with bidirectional expanding & contracting clip-path) */}
          <motion.div
            ref={panelRef}
            initial={{
              opacity: 0.5,
              clipPath: 'inset(0% 28% 88% 28% round 24px)',
            }}
            animate={{
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0% round 22px)',
              transition: {
                duration: 0.26,
                ease: [0.22, 1, 0.36, 1],
              },
            }}
            exit={{
              opacity: 0,
              clipPath: 'inset(0% 28% 88% 28% round 24px)',
              transition: {
                duration: 0.22,
                ease: [0.22, 1, 0.36, 1],
              },
            }}
            style={{ transformOrigin: '50% 0' }}
            className="relative z-10 w-full max-w-[540px] max-h-[calc(100dvh-24px)] flex flex-col rounded-[22px] bg-white shadow-[0_22px_60px_rgba(23,24,26,0.18),0_0_0_1px_rgba(23,24,26,0.08)] overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Search products"
          >
            {/* Top Search Input Row (.sv-input) */}
            <div className="flex items-center gap-2.5 h-[50px] px-4 border-b border-black/[0.07] bg-white">
              <HugeiconsIcon
                icon={Search01Icon}
                size={16}
                className="text-neutral-400 shrink-0"
              />

              {/* SmoothInput from skiper106 with animated fluid caret */}
              <div className="flex-1 flex items-center min-w-0">
                <SmoothInput
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products, brands, categories..."
                  fontSize={15}
                  autoFocus
                  className="w-full bg-transparent text-base sm:text-[15px] font-normal text-neutral-900 placeholder:text-neutral-400 outline-none"
                  wrapperClassName="w-full bg-transparent p-0 max-w-none border-0 has-[:focus-visible]:outline-none"
                  caretClassName="bg-black"
                />
              </div>

              {/* Clear Button if input has text */}
              {searchQuery && (
                <AppTooltip content="Clear search" side="bottom">
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="size-5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Clear search"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} size={12} />
                  </button>
                </AppTooltip>
              )}

              {/* Loading Spinner or Esc Badge */}
              {isSearching ? (
                <div className="size-4 rounded-full border-2 border-neutral-300 border-t-black animate-spin shrink-0" />
              ) : (
                <AppTooltip content="Close search" shortcut="Esc" side="bottom">
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    className="text-[11px] font-medium text-neutral-500 bg-neutral-100 hover:bg-neutral-200 px-2 py-0.5 rounded-full transition-colors cursor-pointer shrink-0"
                    aria-label="Close search"
                  >
                    Esc
                  </button>
                </AppTooltip>
              )}
            </div>

            {/* Scrollable Content Body (.sv-body) */}
            <div className="flex-1 overflow-y-auto px-2 pt-2 pb-3 max-h-[460px] scrollbar-none">
              {/* STATE 1: Empty Search Query -> Show "Newest" and "Browse" */}
              {searchQuery.trim() === '' ? (
                <div>
                  {/* Newest Section — strictly single-row horizontal swipe/scroll rail (up to 5 cards) */}
                  <div className="px-3 pt-1.5 pb-2 text-xs font-medium text-neutral-400 tracking-normal">
                    Newest
                  </div>
                  <div className="relative">
                    <div
                      onWheel={handleHorizontalWheel}
                      className="flex flex-nowrap items-stretch gap-2.5 overflow-x-auto scrollbar-none px-3 pb-1.5 snap-x snap-mandatory touch-pan-x scroll-px-3"
                      style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                      }}
                    >
                      {isLoadingNewest ? (
                        Array.from({ length: 5 }).map((_, idx) => (
                          <div
                            key={`newest-skeleton-${idx}`}
                            className="w-[138px] sm:w-[144px] shrink-0 snap-start flex flex-col text-left p-1.5 rounded-[14px]"
                          >
                            {/* 16:10 Aspect Ratio Thumbnail Skeleton */}
                            <div className="w-full aspect-[16/10] rounded-[8px] overflow-hidden bg-neutral-100 relative mb-1.5 border border-black/[0.04]">
                              <div className="absolute inset-0 bg-gradient-to-r from-neutral-100 via-neutral-200/60 to-neutral-100 bg-[length:200%_100%] animate-shimmer" />
                            </div>
                            {/* Title Skeleton */}
                            <div className="h-[14px] w-4/5 bg-neutral-200/80 rounded-[4px] animate-pulse" />
                            {/* Category / Brand Skeleton */}
                            <div className="h-[11px] w-1/2 bg-neutral-200/50 rounded-[3px] animate-pulse mt-1" />
                            {/* Price Skeleton */}
                            <div className="h-[13px] w-1/3 bg-neutral-200/70 rounded-[4px] animate-pulse mt-1.5" />
                          </div>
                        ))
                      ) : newestProducts.length > 0 ? (
                        newestProducts.map((product) => {
                          const image = getProductImage(product)
                          const price = getProductPrice(product)
                          return (
                            <button
                              key={product._id}
                              type="button"
                              onClick={() => handleProductClick(product.slug)}
                              className="w-[138px] sm:w-[144px] shrink-0 snap-start flex flex-col text-left p-1.5 rounded-[14px] hover:bg-neutral-50 transition-colors group cursor-pointer"
                            >
                              {/* 16:10 Aspect Ratio Thumbnail */}
                              <div className="w-full aspect-[16/10] rounded-[8px] overflow-hidden bg-neutral-100 relative mb-1.5 border border-black/[0.04]">
                                <Image
                                  src={image}
                                  alt={product.title}
                                  fill
                                  sizes="144px"
                                  className="object-cover group-hover:scale-105 transition-transform duration-200"
                                />
                              </div>
                              {/* Title */}
                              <div className="text-[12.5px] font-medium text-neutral-900 truncate leading-snug">
                                {product.title}
                              </div>
                              {/* Category / Brand */}
                              <div className="text-[11px] font-normal text-neutral-400 truncate mt-0.5">
                                {product.brand?.name || product.category?.name || 'Home Appliance'}
                              </div>
                              {/* Price */}
                              {price && (
                                <div className="text-[11.5px] font-medium text-neutral-700 mt-1 tabular-nums">
                                  {price}
                                </div>
                              )}
                            </button>
                          )
                        })
                      ) : null}
                    </div>
                    <div
                      className="pointer-events-none absolute right-0 top-0 bottom-0 w-7 z-10 bg-gradient-to-l from-white via-white/80 to-transparent rounded-r-[10px]"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Browse Categories Section with clean leading gap and progressive right fade */}
                  <div className="px-3 pt-4 pb-2 text-xs font-medium text-neutral-400 tracking-normal">
                    Browse
                  </div>
                  <div className="relative group">
                    {/* Scrollable category pills without visible scrollbar */}
                    <div
                      onWheel={handleHorizontalWheel}
                      className="flex flex-nowrap items-center gap-2 pl-4 pr-8 overflow-x-auto scrollbar-none pb-1.5 touch-pan-x scroll-pl-4"
                      style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                        maskImage:
                          'linear-gradient(90deg, #000 0%, #000 92%, transparent 100%)',
                        WebkitMaskImage:
                          'linear-gradient(90deg, #000 0%, #000 92%, transparent 100%)',
                      }}
                    >
                      {browseItems.map((cat) => (
                        <button
                          key={cat.name}
                          type="button"
                          onClick={() => handleCategoryClick(cat)}
                          className="shrink-0 h-[30px] px-3.5 rounded-full bg-neutral-100 hover:bg-neutral-200/80 text-[12.5px] font-medium text-neutral-800 transition-colors cursor-pointer"
                        >
                          {cat.name}
                        </button>
                      ))}
                    </div>

                    {/* Right progressive edge fade & blur */}
                    <div
                      className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-l from-white via-white/80 to-transparent rounded-r-[10px]"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              ) : searchResults.length === 0 && !isSearching ? (
                /* STATE 2: No Results Found */
                <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                  <div className="size-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-400 mb-2.5">
                    <HugeiconsIcon icon={PackageIcon} size={20} />
                  </div>
                  <p className="text-sm font-medium text-neutral-800">No products found</p>
                  <p className="text-xs font-normal text-neutral-400 mt-1 mb-4">
                    We could not find anything matching &quot;{searchQuery}&quot;
                  </p>
                  {/* Category Pills Suggestion */}
                  <div className="flex flex-wrap justify-center gap-1.5 max-w-sm">
                    {browseItems.slice(0, 5).map((cat) => (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => handleCategoryClick(cat)}
                        className="h-[28px] px-3 rounded-full bg-neutral-100 hover:bg-neutral-200 text-xs font-medium text-neutral-700 transition-colors"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                /* STATE 3: Search Results List (.sv-row) */
                <div role="listbox" aria-label="Search results" className="flex flex-col gap-1 px-1">
                  {searchResults.map((product, idx) => {
                    const image = getProductImage(product)
                    const price = getProductPrice(product)
                    const isSelected = idx === selectedIndex

                    return (
                      <button
                        key={product._id}
                        ref={(el) => {
                          resultRefs.current[idx] = el
                        }}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleProductClick(product.slug)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-3 p-2 rounded-[14px] text-left transition-colors cursor-pointer ${
                          isSelected ? 'bg-neutral-100/80' : 'hover:bg-neutral-50'
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="size-11 sm:w-14 sm:h-9 rounded-[6px] overflow-hidden bg-neutral-100 relative shrink-0 border border-black/[0.04]">
                          <Image
                            src={image}
                            alt={product.title}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-neutral-900 truncate">
                            {product.title}
                          </div>
                          <div className="flex items-center gap-2 text-xs font-normal text-neutral-400 truncate mt-0.5">
                            {product.brand?.name && <span>{product.brand.name}</span>}
                            {product.category?.name && (
                              <>
                                <span className="text-neutral-300">•</span>
                                <span>{product.category.name}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Price & Arrow */}
                        <div className="flex items-center gap-2 shrink-0">
                          {price && (
                            <span className="text-xs font-medium text-neutral-800 tabular-nums">{price}</span>
                          )}
                          <HugeiconsIcon
                            icon={ArrowRight01Icon}
                            size={14}
                            className="text-neutral-400 translate-x-[0.5px]"
                          />
                        </div>
                      </button>
                    )
                  })}

                  <button
                    ref={(el) => {
                      resultRefs.current[searchResults.length] = el
                    }}
                    type="button"
                    role="option"
                    aria-selected={selectedIndex === searchResults.length}
                    onClick={handleViewAllSearch}
                    onMouseEnter={() => setSelectedIndex(searchResults.length)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 mt-1 border-t border-neutral-100 rounded-[12px] text-left text-xs font-medium transition-colors cursor-pointer ${
                      selectedIndex === searchResults.length
                        ? 'bg-neutral-100/80 text-neutral-900'
                        : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                    }`}
                  >
                    <span className="truncate">
                      See all results for &quot;{trimmedQuery}&quot;
                    </span>
                    <HugeiconsIcon icon={ArrowRight01Icon} size={14} className="shrink-0 text-neutral-400" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

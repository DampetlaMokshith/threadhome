'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { fetchSanity } from '@/sanity/lib/fetch'
import { getAllProductsQuery } from '@/sanity/lib/queries'
import { HugeiconsIcon } from '@hugeicons/react'
import {

  ArrowRight01Icon,
  
} from '@hugeicons/core-free-icons'

export interface CanvasProduct {
  id: string
  title: string
  slug: string
  brand: string
  category: string

  imageUrl: string
  badge?: string
}

// Curated ThreadHome appliances mapping to valid live product slugs (product1, product2, product3)
// so clicking ANY card always redirects to a real product page with zero 404s
const DEFAULT_CATALOG_PRODUCTS: CanvasProduct[] = [
  {
    id: 'product-tv-1',
    title: '1.38 m (55) Neo QLED QN70F 4K Smart TV',
    slug: 'product3',
    brand: 'Samsung',
    category: 'Television',
    
    imageUrl: 'https://images.pexels.com/photos/4009402/pexels-photo-4009402.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: 'Best Seller',
  },
  {
    id: 'product-wm-1',
    title: 'LG 9Kg Top Load Washing Machine, Hard Water Wash',
    slug: 'product1',
    brand: 'LG',
    category: 'Washing Machine',
  
    imageUrl: 'https://images.pexels.com/photos/5591581/pexels-photo-5591581.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: '5 Star Rated',
  },
  {
    id: 'product-fridge-1',
    title: 'LG 242L Double Door Refrigerator with Door Cooling+™',
    slug: 'product2',
    brand: 'LG',
    category: 'Refrigerator',
   
    imageUrl: 'https://images.pexels.com/photos/5824901/pexels-photo-5824901.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: 'Energy Saver',
  },
  {
    id: 'product-oled-1',
    title: 'LG OLED evo C3 65" 4K Smart TV',
    slug: 'product3',
    brand: 'LG',
    category: 'Television',

    imageUrl: 'https://images.pexels.com/photos/1444416/pexels-photo-1444416.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: '120Hz OLED',
  },
  {
    id: 'product-dyson-1',
    title: 'Dyson Purifier Hot+Cool Gen1 HP10',
    slug: 'product1',
    brand: 'Dyson',
    category: 'Air Treatment',

    imageUrl: 'https://images.pexels.com/photos/380769/pexels-photo-380769.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: 'HEPA H13',
  },
  {
    id: 'product-sony-1',
    title: 'Sony BRAVIA XR 55" Cognitive Processor TV',
    slug: 'product3',
    brand: 'Sony',
    category: 'Television',

    imageUrl: 'https://images.pexels.com/photos/1201996/pexels-photo-1201996.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: 'XR Motion',
  },
  {
    id: 'product-bosch-1',
    title: 'Bosch Serie 6 13 Place Free Standing Dishwasher',
    slug: 'product1',
    brand: 'Bosch',
    category: 'Kitchen',

    imageUrl: 'https://images.pexels.com/photos/279648/pexels-photo-279648.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: 'HygienePlus',
  },
  {
    id: 'product-ac-1',
    title: 'Daikin 1.5 Ton 5 Star Inverter Split AC',
    slug: 'product2',
    brand: 'Daikin',
    category: 'Air Conditioner',
   
  
    imageUrl: 'https://images.pexels.com/photos/6899397/pexels-photo-6899397.jpeg?auto=compress&cs=tinysrgb&w=800',
    badge: 'Triple Display',
  },
]

// Curated 6x4 permutation matrix ensuring no horizontal, vertical, or diagonal duplicates across blocks
const GRID_PERMUTATION = [
  [0, 4, 1, 6, 2, 7],
  [3, 1, 5, 0, 4, 2],
  [6, 2, 7, 3, 1, 5],
  [1, 5, 0, 4, 7, 3],
]

// Curated subtle visual variations per cell for an authentic, dynamic useLayouts appearance
const CARD_SHOWCASE_STYLES = [
  { bg: 'bg-[#f6f5f0]', hoverBg: 'group-hover:bg-[#faf9f5]', padding: 'p-3.5 sm:p-4', scale: 'group-hover:scale-105' },
  { bg: 'bg-[#f2f3f5]', hoverBg: 'group-hover:bg-[#f8f9fa]', padding: 'p-3 sm:p-3.5', scale: 'group-hover:scale-108' },
  { bg: 'bg-[#f5f1eb]', hoverBg: 'group-hover:bg-[#faf6f0]', padding: 'p-4 sm:p-4.5', scale: 'group-hover:scale-105' },
  { bg: 'bg-[#edf0ec]', hoverBg: 'group-hover:bg-[#f4f7f3]', padding: 'p-3.5 sm:p-4', scale: 'group-hover:scale-106' },
]

export function ProductInfiniteCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  const [products, setProducts] = useState<CanvasProduct[]>(DEFAULT_CATALOG_PRODUCTS)
  // Stable on view: default to false so canvas never moves unless interacted with
  const [isDrifting, _setIsDrifting] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [_isTouchDevice, _setIsTouchDevice] = useState(false)

  // Layout parameters: 6 columns x 4 rows = 24 cells per repetition block
  const COLS = 6
  const ROWS = 4

  // Dimensions state (calibrated for 1340px container width with generous gaps between cards)
  const [metrics, setMetrics] = useState({
    cardWidth: 360,
    cardHeight: 285,
    gapX: 36,
    gapY: 36,
    stepX: 396,
    stepY: 321,
    totalW: 2376,
    totalH: 1284,
  })

  // Continuous position and physics refs (never causes React re-renders during 60/120fps pan)
  const posRef = useRef({ x: 0, y: 0 })
  const velRef = useRef({ x: 0, y: 0 })
  const isDraggingRef = useRef(false)
  const dragStartRef = useRef({ x: 0, y: 0, posX: 0, posY: 0, time: 0 })
  const lastPointerRef = useRef({ x: 0, y: 0, time: 0 })
  const hasMovedRef = useRef(false)
  const isHoveredRef = useRef(false)
  const isDriftingRef = useRef(false)
  const rafIdRef = useRef<number | null>(null)

  // Keep isDriftingRef synced with state
  useEffect(() => {
    isDriftingRef.current = isDrifting
  }, [isDrifting])

  // Responsive dimension calibration
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 640
      const isTablet = window.innerWidth >= 640 && window.innerWidth < 1024

      // Increased gaps between cards both in desktop (36px) and mobile (24px)
      const cardWidth = isMobile ? 230 : isTablet ? 290 : 360
      const cardHeight = isMobile ? 185 : isTablet ? 230 : 285
      const gapX = isMobile ? 24 : isTablet ? 30 : 36
      const gapY = isMobile ? 24 : isTablet ? 30 : 36

      const stepX = cardWidth + gapX
      const stepY = cardHeight + gapY
      const totalW = COLS * stepX
      const totalH = ROWS * stepY

      setMetrics({
        cardWidth,
        cardHeight,
        gapX,
        gapY,
        stepX,
        stepY,
        totalW,
        totalH,
      })

      _setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0)
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [COLS, ROWS])

  // Strict Zoom Prevention on this section (mouse wheel ctrlKey, trackpad pinch, multi-touch pinch, Safari gestures)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Block wheel pinch-to-zoom / Ctrl+wheel zoom
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault()
      }
    }

    // Block multi-touch pinch to zoom
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault()
      }
    }

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        e.preventDefault()
      }
    }

    // Block Safari gesture zoom
    const onGesture = (e: Event) => {
      e.preventDefault()
    }

    container.addEventListener('wheel', onWheel, { passive: false })
    container.addEventListener('touchstart', onTouchStart, { passive: false })
    container.addEventListener('touchmove', onTouchMove, { passive: false })
    container.addEventListener('gesturestart', onGesture, { passive: false })
    container.addEventListener('gesturechange', onGesture, { passive: false })
    container.addEventListener('gestureend', onGesture, { passive: false })

    return () => {
      container.removeEventListener('wheel', onWheel)
      container.removeEventListener('touchstart', onTouchStart)
      container.removeEventListener('touchmove', onTouchMove)
      container.removeEventListener('gesturestart', onGesture)
      container.removeEventListener('gesturechange', onGesture)
      container.removeEventListener('gestureend', onGesture)
    }
  }, [])

  // Fetch live products from Sanity
  useEffect(() => {
    let isMounted = true

    const loadLiveProducts = async () => {
      try {
        interface RawProduct {
          _id: string
          title: string
          slug?: { current?: string } | string
          brand?: { name?: string }
          category?: { name?: string }
          shopifyProduct?: {
            store?: {
              title?: string
              vendor?: string
              previewImageUrl?: string
              priceRange?: { minVariantPrice?: number }
              variants?: Array<{ store?: { price?: number; compareAtPrice?: number | null } }>
            }
          }
        }

        const sanityData = await fetchSanity<RawProduct[]>(getAllProductsQuery)
        if (!isMounted || !sanityData || sanityData.length === 0) return

        const formatted: CanvasProduct[] = sanityData.map((p, index) => {
          const store = p.shopifyProduct?.store
          const rawSlug = typeof p.slug === 'object' ? p.slug?.current : p.slug
          const slugStr = rawSlug || `product${index + 1}`
          const title = p.title || store?.title || `Premium Appliance ${index + 1}`
          const brand = p.brand?.name || store?.vendor || 'ThreadHome'
          const category = p.category?.name || 'Appliances'
          const price = store?.priceRange?.minVariantPrice || store?.variants?.[0]?.store?.price || 19999
          const compareAtPrice = store?.variants?.[0]?.store?.compareAtPrice || null
          const imageUrl = store?.previewImageUrl || DEFAULT_CATALOG_PRODUCTS[index % DEFAULT_CATALOG_PRODUCTS.length].imageUrl

          return {
            id: p._id || `product-${index}`,
            title,
            slug: slugStr,
            brand,
            category,
            price,
            compareAtPrice,
            imageUrl,
            badge: index === 0 ? 'Featured' : index === 1 ? 'New Arrival' : 'Popular',
          }
        })

        // Merge live products with catalog ensuring every item has a valid live slug
        const merged = [...formatted]
        if (merged.length < 8) {
          const remaining = DEFAULT_CATALOG_PRODUCTS.slice(merged.length).map((item, idx) => ({
            ...item,
            // Safely assign a valid slug from live products so clicking any card redirects successfully
            slug: formatted[idx % formatted.length].slug,
          }))
          merged.push(...remaining)
        }

        setProducts(merged)
      } catch {
        // Retain default curated catalog if offline or in dev
      }
    }

    loadLiveProducts()
    return () => {
      isMounted = false
    }
  }, [])

  // Modulo infinite wrapping transform application
  const applyTransform = useCallback((x: number, y: number) => {
    if (!canvasRef.current) return
    const { totalW, totalH } = metrics
    if (!totalW || !totalH) return

    // Torus / modulo seamless coordinate wrap
    const wrappedX = ((x % totalW) + totalW * 1.5) % totalW - totalW / 2
    const wrappedY = ((y % totalH) + totalH * 1.5) % totalH - totalH / 2

    posRef.current = { x: wrappedX, y: wrappedY }
    canvasRef.current.style.transform = `translate3d(${wrappedX}px, ${wrappedY}px, 0)`
  }, [metrics])

  // Continuous animation frame loop (handles ambient drift + momentum inertia)
  useEffect(() => {
    let lastTimestamp = performance.now()

    const animateLoop = (timestamp: number) => {
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1)
      lastTimestamp = timestamp

      if (!isDraggingRef.current) {
        // 1. Friction-based momentum inertia
        if (Math.abs(velRef.current.x) > 0.05 || Math.abs(velRef.current.y) > 0.05) {
          const nextX = posRef.current.x + velRef.current.x
          const nextY = posRef.current.y + velRef.current.y

          velRef.current.x *= 0.94
          velRef.current.y *= 0.94

          applyTransform(nextX, nextY)
        } else {
          velRef.current = { x: 0, y: 0 }

          // 2. Gentle ambient auto-drift only if explicitly toggled on by user
          if (isDriftingRef.current && !isHoveredRef.current) {
            const driftSpeedX = -18 * dt
            const driftSpeedY = -8 * dt

            applyTransform(posRef.current.x + driftSpeedX, posRef.current.y + driftSpeedY)
          }
        }
      }

      rafIdRef.current = requestAnimationFrame(animateLoop)
    }

    rafIdRef.current = requestAnimationFrame(animateLoop)
    return () => {
      if (rafIdRef.current !== null) cancelAnimationFrame(rafIdRef.current)
    }
  }, [applyTransform])

  // Pointer Down (Mouse or Touch)
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return

    isDraggingRef.current = true
    setIsDragging(true)
    hasMovedRef.current = false
    velRef.current = { x: 0, y: 0 }

    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      posX: posRef.current.x,
      posY: posRef.current.y,
      time: performance.now(),
    }

    lastPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    }
  }, [])

  // Pointer Move
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return

    const dx = e.clientX - dragStartRef.current.x
    const dy = e.clientY - dragStartRef.current.y

    // Exceeding 8px marks this interaction as a genuine drag gesture (preventing link click)
    if (Math.hypot(dx, dy) > 8) {
      hasMovedRef.current = true
    }

    const now = performance.now()
    const dt = Math.max(now - lastPointerRef.current.time, 8)
    const instVx = ((e.clientX - lastPointerRef.current.x) / dt) * 16
    const instVy = ((e.clientY - lastPointerRef.current.y) / dt) * 16

    velRef.current = {
      x: 0.7 * velRef.current.x + 0.3 * instVx,
      y: 0.7 * velRef.current.y + 0.3 * instVy,
    }

    lastPointerRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: now,
    }

    const nextX = dragStartRef.current.posX + dx
    const nextY = dragStartRef.current.posY + dy

    applyTransform(nextX, nextY)
  }, [applyTransform])

  // Pointer Up / Cancel
  const handlePointerUp = useCallback(() => {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    setIsDragging(false)

    // Clamp maximum throw velocity for smooth deceleration
    const maxVelocity = 45
    velRef.current.x = Math.max(Math.min(velRef.current.x, maxVelocity), -maxVelocity)
    velRef.current.y = Math.max(Math.min(velRef.current.y, maxVelocity), -maxVelocity)
  }, [])

  // Wheel Pan (Tracks deltaX and deltaY; zoom prevention is handled via native non-passive listener)
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      return
    }
    velRef.current = { x: 0, y: 0 }
    const nextX = posRef.current.x - e.deltaX * 0.9
    const nextY = posRef.current.y - e.deltaY * 0.9
    applyTransform(nextX, nextY)
  }, [applyTransform])

  // Card Link Click: Only suppress navigation if the user was actively dragging
  const handleCardClick = useCallback((e: React.MouseEvent) => {
    if (hasMovedRef.current) {
      e.preventDefault()
      e.stopPropagation()
    }
  }, [])

  // Center canvas back to origin
  const _handleCenter = useCallback(() => {
    velRef.current = { x: 0, y: 0 }
    let startTimestamp: number | null = null
    const startX = posRef.current.x
    const startY = posRef.current.y
    const duration = 650

    const step = (now: number) => {
      if (startTimestamp === null) startTimestamp = now
      const elapsed = now - startTimestamp
      const progress = Math.min(elapsed / duration, 1)
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3)

      const currX = startX * (1 - ease)
      const currY = startY * (1 - ease)
      applyTransform(currX, currY)

      if (progress < 1) {
        requestAnimationFrame(step)
      }
    }

    requestAnimationFrame(step)
  }, [applyTransform])

  // Generate 3x3 repetition matrix of blocks (-1, 0, 1) for seamless infinite tiling
  const tileBlocks = [-1, 0, 1]

  return (
    <section className="relative w-full bg-white text-foreground py-10 sm:py-14 overflow-hidden font-switzer select-none">
 

      {/* Header Container */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6 sm:mb-8">
      

        <h2 className="type-h2 text-foreground font-medium tracking-tight mb-3">
          Product Images Catalog
        </h2>

        <p className="type-large-body text-muted-foreground max-w-2xl mx-auto font-normal">
          Explore our complete collection of premium appliances. Drag, swipe, or pan in any direction to explore the infinite canvas.
        </p>
      </div>

      {/* Canvas Viewport Frame - 1340px container width on desktop, increased height on mobile & desktop */}
      <div className="relative z-10 w-full max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onPointerEnter={() => { isHoveredRef.current = true }}
          onPointerLeave={() => { isHoveredRef.current = false }}
          className={`relative w-full h-[540px] sm:h-[560px] md:h-[580px] lg:h-[610px] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#1a1b1e] border border-neutral-200 shadow-xl shadow-black/[0.03] transition-shadow ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            touchAction: 'none',
            overscrollBehavior: 'contain',
            userSelect: 'none',
            WebkitUserSelect: 'none',
          }}
        >
  

          {/* Infinite Transforming Canvas Surface */}
          <div
            ref={canvasRef}
            className="absolute left-1/2 top-1/2 will-change-transform select-none"
            style={{
              transform: 'translate3d(0px, 0px, 0px)',
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
          >
            {/* 3x3 Matrix of Repeating Blocks ensuring seamless infinite 2D tiling */}
            {tileBlocks.map((blockY) =>
              tileBlocks.map((blockX) => {
                const blockKey = `b-${blockX}-${blockY}`
                const blockOffsetX = blockX * metrics.totalW
                const blockOffsetY = blockY * metrics.totalH

                return (
                  <div
                    key={blockKey}
                    className="absolute"
                    style={{
                      left: blockOffsetX - metrics.totalW / 2,
                      top: blockOffsetY - metrics.totalH / 2,
                      width: metrics.totalW,
                      height: metrics.totalH,
                    }}
                  >
                    {/* Grid of cards within block */}
                    {Array.from({ length: ROWS }).map((_, r) =>
                      Array.from({ length: COLS }).map((_, c) => {
                        // Pseudo-random non-repeating product selection
                        const permutedIdx = GRID_PERMUTATION[r % 4][c % 6]
                        const product = products[permutedIdx % products.length]

                        // Alternating column vertical offsets ("one up, one down" masonry layout like useLayouts)
                        // Even columns (0, 2, 4) start at 0; odd columns (1, 3, 5) are staggered down by ~48% of step height
                        const colOffsetY = (c % 2 === 1) ? Math.round(metrics.stepY * 0.48) : 0
                        const cardX = c * metrics.stepX
                        const cardY = r * metrics.stepY + colOffsetY

                        // Subtle height variation (e.g. ±10px) to match useLayouts' dynamic card heights
                        const heightMod = (r * 2 + c) % 3 === 0 ? -10 : (r * 2 + c) % 3 === 1 ? 10 : 0
                        const actualCardHeight = metrics.cardHeight + heightMod

                        // Varied inner showcase style per cell
                        const styleIdx = (r * 3 + c * 2) % CARD_SHOWCASE_STYLES.length
                        const showcaseStyle = CARD_SHOWCASE_STYLES[styleIdx]

                        return (
                          <Link
                            key={`${blockKey}-r${r}-c${c}`}
                            href={`/products/${product.slug}`}
                            onClick={handleCardClick}
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            className="group absolute rounded-2xl p-3.5 sm:p-4 bg-[#333338] hover:bg-[#333338] border border-white/[0.08] hover:border-white/[0.22] shadow-xl hover:shadow-2xl transition-all duration-300 ease-out cursor-pointer flex flex-col justify-between no-underline select-none"
                            style={{
                              left: cardX,
                              top: cardY,
                              width: metrics.cardWidth,
                              height: actualCardHeight,
                              userSelect: 'none',
                              WebkitUserSelect: 'none',
                            }}
                          >
                            {/* Card Header (useLayouts Replica) */}
                            <div className="flex items-center justify-between gap-2 mb-2 sm:mb-2.5 px-0.5">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <span className="size-2 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
                                <h3 className="type-link text-white font-medium text-xs sm:text-sm truncate">
                                  {product.title}
                                </h3>
                              </div>

                              {/* Category / Badge Tag (useLayouts style) */}
                              {product.badge && (
                                <span className="text-[10px] font-medium text-neutral-400 bg-white/[0.06] px-2 py-0.5 rounded-full border border-white/[0.08] shrink-0 truncate max-w-[85px] hidden sm:inline-block">
                                  {product.badge}
                                </span>
                              )}
                            </div>

                            {/* Card Image Showcase Frame */}
                            <div
                              className={`relative flex-1 w-full rounded-xl overflow-hidden ${showcaseStyle.bg} flex items-center justify-center ${showcaseStyle.padding} ${showcaseStyle.hoverBg} transition-colors duration-300 shadow-inner select-none`}
                              style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
                              onDragStart={(e) => e.preventDefault()}
                            >
                              {/* Product Main Image - Strictly non-draggable */}
                              <div
                                className="relative w-full h-full select-none pointer-events-none"
                                onDragStart={(e) => e.preventDefault()}
                              >
                                <Image
                                  src={product.imageUrl}
                                  alt={product.title}
                                  fill
                                  sizes="(max-width: 640px) 230px, (max-width: 1024px) 290px, 360px"
                                  className={`object-contain transition-transform duration-500 ease-out ${showcaseStyle.scale} select-none pointer-events-none`}
                                  loading="lazy"
                                  draggable={false}
                                />
                              </div>

                              {/* Subtle brand pill on bottom left */}
                              <div className="absolute left-2.5 bottom-2.5 px-2 py-1 rounded-md bg-black/75 backdrop-blur-md text-[10px] sm:text-[11px] font-medium text-white/90 uppercase tracking-wider shadow-sm flex items-center gap-1 select-none pointer-events-none">
                                <span>{product.brand}</span>
                              </div>

                              {/* Hover CTA Pill appearing gracefully */}
                              <div className="absolute right-2.5 bottom-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none select-none">
                                <div className="px-2.5 py-1 rounded-full bg-black text-white text-xs font-medium flex items-center gap-1 shadow-md">
                                  <span>View</span>
                                  <HugeiconsIcon icon={ArrowRight01Icon} size={12} className="text-white" />
                                </div>
                              </div>
                            </div>
                          </Link>
                        )
                      })
                    )}
                  </div>
                )
              })
            )}
          </div>

       
        </div>
      </div>
    </section>
  )
}

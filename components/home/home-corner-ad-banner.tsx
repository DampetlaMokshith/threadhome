'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

interface AdBannerSlide {
  id: string
  type: 'video' | 'image'
  src: string
  poster?: string
  title: string
  ctaLabel: string
  href: string
}

type SnapCorner = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'
type BannerLifecycleState = 'pending' | 'visible' | 'dismissed'

const AD_SLIDES: AdBannerSlide[] = [
  {
    id: 'ad-smart-living',
    type: 'video',
    src: 'https://res.cloudinary.com/awi6am1f/video/upload/f_auto,q_auto/v1797006617/threadhomehero4.webm',
    poster: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp',
    title: 'Smart Home Edit',
    ctaLabel: 'Shop All',
    href: '/products',
  },
  {
    id: 'ad-neo-qled',
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp',
    title: 'Neo QLED 4K Series',
    ctaLabel: 'Explore',
    href: '/products/product3',
  },
  {
    id: 'ad-laundry',
    type: 'video',
    src: 'https://res.cloudinary.com/awi6am1f/video/upload/f_auto,q_auto/v1797006685/threadhomehero5.webm',
    poster: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero3.webp',
    title: '5-Star Laundry Care',
    ctaLabel: 'View',
    href: '/products/product1',
  },
  {
    id: 'ad-cooling',
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero2.jpg',
    title: 'Modern Cooling',
    ctaLabel: 'Brands',
    href: '/brands',
  },
]

const IMAGE_SLIDE_DURATION = 5
const APPEAR_DELAY_MS = 450
const SCROLL_DOWN_THRESHOLD = 120
const SCROLL_UP_DELTA = 6
const DRAG_ACTIVATION_PX = 6

const AD_STATE_STORAGE_KEY = 'threadhome_corner_ad_state'
const AD_CORNER_STORAGE_KEY = 'threadhome_corner_ad_corner'
const AD_SLIDE_STORAGE_KEY = 'threadhome_corner_ad_slide'

const VALID_CORNERS = new Set<SnapCorner>([
  'bottom-left',
  'bottom-right',
  'top-left',
  'top-right',
])

function readSessionStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage.getItem(key) : null
  } catch {
    return null
  }
}

function writeSessionStorage(key: string, value: string) {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(key, value)
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/** Computes exact viewport pixel coordinates for a given resting corner and banner size. */
function getCornerCoordinates(
  corner: SnapCorner,
  shellW: number,
  shellH: number,
  viewport: { width: number; height: number },
) {
  const isCompact = viewport.width < 640
  const sideInset = isCompact ? 12 : 16
  const bottomInset = isCompact ? 12 : 16
  const topInset = isCompact ? 72 : 80

  const isRight = corner === 'bottom-right' || corner === 'top-right'
  const isTop = corner === 'top-left' || corner === 'top-right'

  const maxX = Math.max(sideInset, viewport.width - sideInset - shellW)
  const maxY = Math.max(bottomInset, viewport.height - bottomInset - shellH)

  return {
    x: isRight ? maxX : sideInset,
    y: isTop ? Math.min(topInset, maxY) : maxY,
  }
}

/**
 * Floating draggable homepage ad banner replicating CornerPlayer controls
 * across multiple mixed video/image slides. Appears in bottom-left after
 * upward scroll, persists across home re-visits once revealed, and dismisses
 * cleanly only when the user clicks the close button.
 */
export function HomeCornerAdBanner({
  defaultMuted = true,
  autoPlay = true,
}: {
  defaultMuted?: boolean
  autoPlay?: boolean
}) {
  const pathname = usePathname()
  const prefersReducedMotion = useReducedMotion()

  const [bannerState, setBannerState] = useState<BannerLifecycleState>('pending')
  const [activeIndex, setActiveIndex] = useState(0)
  const [isMuted, setIsMuted] = useState(defaultMuted)
  const [failedSlides, setFailedSlides] = useState<Record<string, boolean>>({})
  const [isPlaying, setIsPlaying] = useState(autoPlay)
  const [isEnlarged, setIsEnlarged] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(IMAGE_SLIDE_DURATION)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isTouchViewport, setIsTouchViewport] = useState(false)
  const [viewport, setViewport] = useState({ width: 1280, height: 800 })
  const [corner, setCorner] = useState<SnapCorner>('bottom-left')
  const [isDragging, setIsDragging] = useState(false)
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const progressTrackRef = useRef<HTMLDivElement>(null)
  const suppressClickRef = useRef(false)

  const activeSlide = AD_SLIDES[activeIndex]
  const hasSource = !failedSlides[activeSlide.id]
  const hasAppeared = bannerState === 'visible'

  // Track responsive dimensions & touch-capable screens
  useEffect(() => {
    const syncViewport = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
      setIsTouchViewport(
        window.matchMedia('(hover: none)').matches || window.innerWidth < 640,
      )
    }

    syncViewport()
    window.addEventListener('resize', syncViewport, { passive: true })
    return () => window.removeEventListener('resize', syncViewport)
  }, [])

  // Restore session visibility/corner across route transitions, or wait for scroll-up trigger on '/'
  useEffect(() => {
    if (pathname !== '/') return

    const savedCorner = readSessionStorage(AD_CORNER_STORAGE_KEY)
    if (savedCorner && VALID_CORNERS.has(savedCorner as SnapCorner)) {
      setCorner(savedCorner as SnapCorner)
    }

    const savedSlideRaw = readSessionStorage(AD_SLIDE_STORAGE_KEY)
    if (savedSlideRaw !== null) {
      const parsedIndex = Number.parseInt(savedSlideRaw, 10)
      if (!Number.isNaN(parsedIndex) && parsedIndex >= 0 && parsedIndex < AD_SLIDES.length) {
        setActiveIndex(parsedIndex)
        setDuration(AD_SLIDES[parsedIndex].type === 'image' ? IMAGE_SLIDE_DURATION : 0)
      }
    }

    const savedState = readSessionStorage(AD_STATE_STORAGE_KEY)
    if (savedState === 'dismissed') {
      setBannerState('dismissed')
      return
    }
    if (savedState === 'visible') {
      setBannerState('visible')
      return
    }

    let lastScrollY = window.scrollY
    let hasScrolledDown = window.scrollY >= SCROLL_DOWN_THRESHOLD
    let revealTimer: ReturnType<typeof setTimeout> | null = null

    const handleScroll = () => {
      const currentY = window.scrollY
      if (currentY >= SCROLL_DOWN_THRESHOLD) {
        hasScrolledDown = true
      }

      const isScrollingUp = currentY < lastScrollY - SCROLL_UP_DELTA
      if (hasScrolledDown && isScrollingUp && !revealTimer) {
        revealTimer = setTimeout(() => {
          writeSessionStorage(AD_STATE_STORAGE_KEY, 'visible')
          setBannerState('visible')
        }, APPEAR_DELAY_MS)
      }

      lastScrollY = currentY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (revealTimer) clearTimeout(revealTimer)
    }
  }, [pathname])

  const goToSlide = useCallback((nextIndex: number) => {
    const normalized = (nextIndex + AD_SLIDES.length) % AD_SLIDES.length
    const targetSlide = AD_SLIDES[normalized]
    setActiveIndex(normalized)
    setCurrentTime(0)
    setDuration(targetSlide.type === 'image' ? IMAGE_SLIDE_DURATION : 0)
    writeSessionStorage(AD_SLIDE_STORAGE_KEY, String(normalized))
  }, [])

  const goToNextSlide = useCallback(() => {
    goToSlide(activeIndex + 1)
  }, [activeIndex, goToSlide])

  const goToPrevSlide = useCallback(() => {
    goToSlide(activeIndex - 1)
  }, [activeIndex, goToSlide])

  // Keep video playback & mute state synchronized when revealed or switched
  useEffect(() => {
    if (!hasAppeared || activeSlide.type !== 'video') return
    const el = videoRef.current
    if (!el) return

    el.muted = isMuted
    if (isPlaying) {
      el.play().catch(() => {})
    } else {
      el.pause()
    }
  }, [hasAppeared, isPlaying, isMuted, activeSlide.id, activeSlide.type])

  // Smooth timed playback for image slides (or failed slide fallback)
  useEffect(() => {
    if (!hasAppeared || !isPlaying || isScrubbing || isDragging) return
    if (activeSlide.type !== 'image' && hasSource) return

    const tickMs = 50
    const timer = setInterval(() => {
      setCurrentTime((prev) => Math.min(IMAGE_SLIDE_DURATION, prev + tickMs / 1000))
    }, tickMs)

    return () => clearInterval(timer)
  }, [hasAppeared, isPlaying, isScrubbing, isDragging, activeSlide.type, hasSource])

  // Advance image slides cleanly outside state updaters
  useEffect(() => {
    if (
      hasAppeared &&
      isPlaying &&
      !isScrubbing &&
      !isDragging &&
      (activeSlide.type === 'image' || !hasSource) &&
      currentTime >= IMAGE_SLIDE_DURATION
    ) {
      goToNextSlide()
    }
  }, [
    currentTime,
    hasAppeared,
    isPlaying,
    isScrubbing,
    isDragging,
    activeSlide.type,
    hasSource,
    goToNextSlide,
  ])

  const handleTimeUpdate = () => {
    if (!isScrubbing && videoRef.current && activeSlide.type === 'video') {
      setCurrentTime(videoRef.current.currentTime)
    }
  }

  const handleLoadedMetadata = () => {
    if (videoRef.current?.duration && activeSlide.type === 'video') {
      setDuration(videoRef.current.duration)
    }
  }

  const togglePlay = (e?: React.MouseEvent) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    e?.stopPropagation()
    if (activeSlide.type === 'video' && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {})
        setIsPlaying(true)
      } else {
        videoRef.current.pause()
        setIsPlaying(false)
      }
      return
    }
    setIsPlaying((prev) => !prev)
  }

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const next = !isMuted
    if (videoRef.current) {
      videoRef.current.muted = next
    }
    setIsMuted(next)
  }

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation()
    videoRef.current?.pause()
    writeSessionStorage(AD_STATE_STORAGE_KEY, 'dismissed')
    setBannerState('dismissed')
  }

  const handleScrub = useCallback(
    (clientX: number) => {
      const effectiveDuration =
        activeSlide.type === 'video' ? duration : IMAGE_SLIDE_DURATION
      if (!progressTrackRef.current || effectiveDuration <= 0) return

      const rect = progressTrackRef.current.getBoundingClientRect()
      const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
      const targetTime = pos * effectiveDuration
      setCurrentTime(targetTime)

      if (activeSlide.type === 'video' && videoRef.current) {
        videoRef.current.currentTime = targetTime
      }
    },
    [activeSlide.type, duration],
  )

  const handleScrubPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation()
    setIsScrubbing(true)
    handleScrub(e.clientX)

    const onMove = (ev: PointerEvent) => handleScrub(ev.clientX)
    const onUp = () => {
      setIsScrubbing(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const isCompactViewport = viewport.width < 640
  const openW = isEnlarged
    ? isCompactViewport
      ? Math.min(264, viewport.width - 24)
      : 280
    : isCompactViewport
    ? 164
    : 180

  const openH = isEnlarged
    ? Math.min(isCompactViewport ? 420 : 498, Math.max(220, viewport.height - 96))
    : isCompactViewport
    ? 268
    : 320

  const targetCornerPos = getCornerCoordinates(corner, openW, openH, viewport)

  const handleDragPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return

    const targetEl = e.target as HTMLElement | null
    if (targetEl?.closest('[data-no-drag="true"]')) return

    const startClientX = e.clientX
    const startClientY = e.clientY
    const originPos = getCornerCoordinates(corner, openW, openH, viewport)
    const minPad = 8
    const maxX = Math.max(minPad, viewport.width - minPad - openW)
    const maxY = Math.max(minPad, viewport.height - minPad - openH)

    let hasMoved = false
    let prevX = originPos.x
    let prevY = originPos.y
    let prevTime = performance.now()
    let vx = 0
    let vy = 0

    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startClientX
      const dy = ev.clientY - startClientY

      if (!hasMoved && Math.hypot(dx, dy) < DRAG_ACTIVATION_PX) {
        return
      }

      if (!hasMoved) {
        hasMoved = true
        suppressClickRef.current = true
        setIsDragging(true)
      }

      const nextX = Math.max(minPad, Math.min(maxX, originPos.x + dx))
      const nextY = Math.max(minPad, Math.min(maxY, originPos.y + dy))

      const now = performance.now()
      const dt = Math.max(8, now - prevTime)
      vx = (nextX - prevX) / dt
      vy = (nextY - prevY) / dt
      prevX = nextX
      prevY = nextY
      prevTime = now

      setDragPos({ x: nextX, y: nextY })
    }

    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)

      if (!hasMoved) return

      // Project final center slightly along release velocity, then snap to a left/right corner
      const projectedCenterX = prevX + vx * 120 + openW / 2
      const projectedCenterY = prevY + vy * 120 + openH / 2
      const horizontal = projectedCenterX < viewport.width / 2 ? 'left' : 'right'
      const vertical = projectedCenterY < viewport.height * 0.42 ? 'top' : 'bottom'
      const nextCorner = `${vertical}-${horizontal}` as SnapCorner

      setCorner(nextCorner)
      writeSessionStorage(AD_CORNER_STORAGE_KEY, nextCorner)
      setIsDragging(false)
      setDragPos(null)

      // Clear click suppression cleanly after pointerup/click event phase
      setTimeout(() => {
        suppressClickRef.current = false
      }, 50)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const effectiveDuration =
    activeSlide.type === 'image' ? IMAGE_SLIDE_DURATION : duration
  const progressPercent =
    effectiveDuration > 0
      ? Math.min(100, (currentTime / effectiveDuration) * 100)
      : 0

  const showControls = isHovered || isScrubbing || isTouchViewport || !isPlaying
  const isRightCorner = corner === 'bottom-right' || corner === 'top-right'
  const isTopCorner = corner === 'top-left' || corner === 'top-right'
  const isVisibleOnHome = pathname === '/' && hasAppeared
  const activePos = isDragging && dragPos ? dragPos : targetCornerPos
  const sharedSpring = prefersReducedMotion
    ? ({ duration: 0.15 } as const)
    : ({ type: 'spring', stiffness: 360, damping: 32, mass: 0.9 } as const)
  const entranceTransition = prefersReducedMotion
    ? ({ duration: 0.15 } as const)
    : ({
        opacity: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
        scale: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
        x: sharedSpring,
        y: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
      } as const)

  return (
    <AnimatePresence>
      {isVisibleOnHome && (
        <motion.div
          key="home-corner-ad-banner"
          initial={
            prefersReducedMotion
              ? { x: targetCornerPos.x, y: targetCornerPos.y, opacity: 0 }
              : { x: targetCornerPos.x, y: targetCornerPos.y + 14, opacity: 0, scale: 0.96 }
          }
          animate={{
            x: activePos.x,
            y: activePos.y,
            opacity: 1,
            scale: isDragging ? 1.02 : 1,
          }}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  scale: 0.96,
                  y: activePos.y + 10,
                  transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
                }
          }
          transition={isDragging ? { duration: 0 } : entranceTransition}
          className="pointer-events-none fixed top-0 left-0 z-40 font-switzer will-change-transform transform-gpu"
        >
          <motion.div
            onPointerDown={handleDragPointerDown}
            initial={false}
            transition={sharedSpring}
            style={{
              originX: isRightCorner ? 1 : 0,
              originY: isTopCorner ? 0 : 1,
            }}
            animate={{
              width: `${openW}px`,
              height: `${openH}px`,
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className={`pointer-events-auto relative max-w-[calc(100vw-1.5rem)] touch-none overflow-hidden rounded-2xl bg-[#111111] ring-1 ring-black/15 select-none ${
              isDragging
                ? 'cursor-grabbing shadow-2xl shadow-black/35'
                : 'cursor-grab shadow-xl shadow-black/25'
            }`}
          >
            {hasSource ? (
              activeSlide.type === 'video' ? (
                <video
                  key={activeSlide.id}
                  ref={videoRef}
                  poster={activeSlide.poster}
                  autoPlay={autoPlay}
                  muted={isMuted}
                  playsInline
                  preload="metadata"
                  onClick={togglePlay}
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onEnded={goToNextSlide}
                  onError={() =>
                    setFailedSlides((prev) => ({ ...prev, [activeSlide.id]: true }))
                  }
                  className="block h-full w-full object-cover"
                >
                  <source src={activeSlide.src} type="video/webm" />
                </video>
              ) : (
                <div
                  onClick={togglePlay}
                  className="relative h-full w-full"
                  role="button"
                  tabIndex={0}
                  aria-label={isPlaying ? 'Pause showcase' : 'Play showcase'}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault()
                      togglePlay()
                    }
                  }}
                >
                  <Image
                    key={activeSlide.id}
                    src={activeSlide.src}
                    alt={activeSlide.title}
                    fill
                    sizes="(max-width: 640px) 264px, 280px"
                    draggable={false}
                    className="pointer-events-none object-cover"
                    onError={() =>
                      setFailedSlides((prev) => ({ ...prev, [activeSlide.id]: true }))
                    }
                  />
                </div>
              )
            ) : (
              <div
                onClick={togglePlay}
                className="flex h-full w-full items-center justify-center bg-neutral-900 px-3 text-center text-xs text-neutral-300"
              >
                Preview unavailable
              </div>
            )}

            {/* Readability Scrims */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-linear-to-b from-black/55 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/80 via-black/35 to-transparent"
            />

            {/* Top Controls (Mute, Enlarge/Shrink, Dismiss Close) */}
            <div
              data-no-drag="true"
              className={`absolute top-2 right-2 left-2 z-20 flex justify-between transition-opacity duration-200 ${
                showControls ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-xs backdrop-blur-xs transition-transform hover:bg-white active:scale-95 cursor-pointer"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M11 5 6 9H2v6h4l5 4z" />
                      <line x1="22" y1="9" x2="16" y2="15" />
                      <line x1="16" y1="9" x2="22" y2="15" />
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M11 5 6 9H2v6h4l5 4z" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsEnlarged((v) => !v)
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-xs backdrop-blur-xs transition-transform hover:bg-white active:scale-95 cursor-pointer"
                  aria-label={isEnlarged ? 'Shrink' : 'Enlarge'}
                >
                  {isEnlarged ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="4 14 10 14 10 20" />
                      <polyline points="20 10 14 10 14 4" />
                      <line x1="14" y1="10" x2="21" y2="3" />
                      <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="15 3 21 3 21 9" />
                      <polyline points="9 21 3 21 3 15" />
                      <line x1="21" y1="3" x2="14" y2="10" />
                      <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-xs backdrop-blur-xs transition-transform hover:bg-white active:scale-95 cursor-pointer"
                aria-label="Close ad"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Previous / Next Slide Controls */}
            <div
              data-no-drag="true"
              className={`pointer-events-none absolute inset-x-1.5 top-1/2 z-20 flex -translate-y-1/2 justify-between transition-opacity duration-200 ${
                showControls ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goToPrevSlide()
                }}
                className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition-transform hover:bg-black/65 active:scale-95 cursor-pointer"
                aria-label="Previous ad"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  goToNextSlide()
                }}
                className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-xs transition-transform hover:bg-black/65 active:scale-95 cursor-pointer"
                aria-label="Next ad"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            {/* Paused Indicator */}
            {!isPlaying && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M6.90588 4.53682C6.50592 4.2998 6 4.58808 6 5.05299V18.947C6 19.4119 6.50592 19.7002 6.90588 19.4632L18.629 12.5162C19.0211 12.2838 19.0211 11.7162 18.629 11.4838L6.90588 4.53682Z" />
                  </svg>
                </div>
              </div>
            )}

            {/* Ad Overlay Metadata & CTA */}
            <div className="pointer-events-none absolute right-2.5 bottom-3.5 left-2.5 z-10 flex items-end justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-1.5">
                  <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-medium tracking-wider text-white uppercase backdrop-blur-xs">
                    Ad
                  </span>
                  <span className="text-[10px] font-medium text-white/75 tabular-nums">
                    {activeIndex + 1}/{AD_SLIDES.length}
                  </span>
                </div>
                <p className="truncate text-xs font-medium text-white">
                  {activeSlide.title}
                </p>
              </div>

              <Link
                href={activeSlide.href}
                data-no-drag="true"
                onClick={(e) => e.stopPropagation()}
                className="pointer-events-auto shrink-0 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-medium text-neutral-900 shadow-xs transition-transform hover:bg-white active:scale-95"
              >
                {activeSlide.ctaLabel}
              </Link>
            </div>

            {/* Slim Bottom Progress Bar (no hover expansion or timestamp popup) */}
            <div
              data-no-drag="true"
              onPointerDown={handleScrubPointerDown}
              className="absolute right-0 bottom-0 left-0 z-20 flex h-3 cursor-pointer touch-none flex-col justify-end"
            >
              <div
                ref={progressTrackRef}
                className="h-0.5 w-full overflow-hidden bg-white/40"
              >
                <div
                  className="h-full bg-white"
                  style={{
                    width: `${progressPercent}%`,
                    transition: isScrubbing ? 'none' : 'width 0.1s linear',
                  }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

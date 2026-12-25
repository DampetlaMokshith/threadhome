'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, animate, useMotionValue, AnimatePresence } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Cancel01Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FavouriteIcon,
  RotateLeft01Icon,
  SearchAddIcon,
  SearchMinusIcon,
} from '@hugeicons/core-free-icons'
import { Lens } from '@/components/ui/lens'

interface ProductImage {
  id: string
  url: string
  altText: string | null
  width: number
  height: number
}

interface ProductImageCarouselProps {
  images: ProductImage[]
  productTitle: string
}

const FULL_WIDTH_PX = 64
const COLLAPSED_WIDTH_PX = 64
const GAP_PX = 8
const MARGIN_PX = 0

export function ProductImageCarousel({ images, productTitle }: ProductImageCarouselProps) {
  const totalImages = images?.length ?? 0
  const [index, setIndex] = useState<number>(0)
  const [trackIndex, setTrackIndex] = useState<number>(totalImages > 1 ? 1 : 0)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [hovering, setHovering] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [zoomScale, setZoomScale] = useState(1)
  const [heartBurstKey, setHeartBurstKey] = useState(0)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const thumbnailsRef = useRef<HTMLDivElement | null>(null)
  const trackIndexRef = useRef<number>(totalImages > 1 ? 1 : 0)
  const hasInitializedRef = useRef(false)
  const didDragRef = useRef(false)
  const skipNextAnimateRef = useRef(false)
  const lastTapTimeRef = useRef(0)
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const heartBurstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pinchStartDistRef = useRef<number | null>(null)
  const pinchStartScaleRef = useRef<number>(1)
  const zoomSwipeStartRef = useRef<{ x: number; y: number } | null>(null)

  const x = useMotionValue(0)
  const extendedImages =
    totalImages > 1 ? [images[totalImages - 1], ...images, images[0]] : images

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)')
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!zoomOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false)
        setZoomScale(1)
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleEsc)
    }
  }, [zoomOpen])

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current)
      if (heartBurstTimerRef.current) clearTimeout(heartBurstTimerRef.current)
    }
  }, [])

  const rebaseIfAtClone = useCallback(() => {
    if (totalImages <= 1 || !containerRef.current) return trackIndexRef.current
    const w = containerRef.current.offsetWidth || 1
    let current = trackIndexRef.current
    if (current >= totalImages + 1) {
      const stepsWrapped = Math.floor((current - 1) / totalImages)
      current -= stepsWrapped * totalImages
      x.set(x.get() + stepsWrapped * totalImages * w)
      trackIndexRef.current = current
    } else if (current <= 0) {
      const stepsWrapped = Math.floor(-current / totalImages) + 1
      current += stepsWrapped * totalImages
      x.set(x.get() - stepsWrapped * totalImages * w)
      trackIndexRef.current = current
    }
    return current
  }, [totalImages, x])

  const goPrev = useCallback(() => {
    if (totalImages <= 1) return
    const current = rebaseIfAtClone()
    const nextTrack = current - 1
    trackIndexRef.current = nextTrack
    setIndex((prev) => (prev - 1 + totalImages) % totalImages)
    setTrackIndex(nextTrack)
  }, [totalImages, rebaseIfAtClone])

  const goNext = useCallback(() => {
    if (totalImages <= 1) return
    const current = rebaseIfAtClone()
    const nextTrack = current + 1
    trackIndexRef.current = nextTrack
    setIndex((prev) => (prev + 1) % totalImages)
    setTrackIndex(nextTrack)
  }, [totalImages, rebaseIfAtClone])

  const goToIndex = useCallback(
    (nextIndex: number) => {
      if (totalImages <= 1) {
        trackIndexRef.current = 0
        setIndex(0)
        setTrackIndex(0)
        return
      }
      rebaseIfAtClone()
      const nextTrack = nextIndex + 1
      trackIndexRef.current = nextTrack
      setIndex(nextIndex)
      setTrackIndex(nextTrack)
    },
    [totalImages, rebaseIfAtClone]
  )

  useEffect(() => {
    if (totalImages <= 1) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return

      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (document.querySelector('[role="dialog"]')) return

      e.preventDefault()
      if (e.key === 'ArrowLeft') {
        goPrev()
      } else {
        goNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [totalImages, goPrev, goNext])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    let lastWidth = el.offsetWidth || 1
    const observer = new ResizeObserver(() => {
      const nextWidth = el.offsetWidth || 1
      if (Math.abs(nextWidth - lastWidth) > 0.5) {
        lastWidth = nextWidth
        if (!isDragging) {
          x.set(-trackIndexRef.current * nextWidth)
        }
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [isDragging, x])

  useEffect(() => {
    if (!isDragging && containerRef.current) {
      const containerWidth = containerRef.current.offsetWidth || 1
      const targetX = -trackIndex * containerWidth

      if (!hasInitializedRef.current) {
        hasInitializedRef.current = true
        x.set(targetX)
        return
      }

      if (skipNextAnimateRef.current) {
        skipNextAnimateRef.current = false
        x.set(targetX)
        return
      }

      const controls = animate(x, targetX, {
        type: 'spring',
        stiffness: 340,
        damping: 32,
        mass: 0.85,
        onComplete: () => {
          if (totalImages <= 1 || !containerRef.current) return
          const w = containerRef.current.offsetWidth || 1
          if (trackIndex <= 0) {
            const wrapped = totalImages
            skipNextAnimateRef.current = true
            trackIndexRef.current = wrapped
            x.set(-wrapped * w)
            setTrackIndex(wrapped)
          } else if (trackIndex >= totalImages + 1) {
            const wrapped = 1
            skipNextAnimateRef.current = true
            trackIndexRef.current = wrapped
            x.set(-wrapped * w)
            setTrackIndex(wrapped)
          }
        },
      })

      return () => controls.stop()
    }
  }, [trackIndex, totalImages, x, isDragging])

  useEffect(() => {
    if (thumbnailsRef.current) {
      let scrollPosition = 0
      for (let i = 0; i < index; i++) {
        scrollPosition += COLLAPSED_WIDTH_PX + GAP_PX
      }

      scrollPosition += MARGIN_PX

      const containerWidth = thumbnailsRef.current.offsetWidth
      const centerOffset = containerWidth / 2 - FULL_WIDTH_PX / 2
      scrollPosition -= centerOffset

      thumbnailsRef.current.scrollTo({
        left: scrollPosition,
        behavior: 'smooth',
      })
    }
  }, [index])

  if (!images || images.length === 0) {
    return (
      <div className="w-full aspect-square bg-gray-100 flex items-center justify-center">
        <p className="text-gray-400">No images available</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="flex flex-col gap-1 sm:gap-3">
        {/* Main Carousel */}
        <div
          data-product-main-image="true"
          className="group relative overflow-hidden bg-white aspect-[4/3]"
          ref={containerRef}
        >
          {totalImages > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                onMouseEnter={() => setHovering(false)}
                aria-label="Previous product image"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 size-9 rounded-full bg-white/85 hover:bg-white border border-black/[0.08] shadow-xs backdrop-blur-md items-center justify-center text-neutral-800 cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-[opacity,transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95"
              >
                <HugeiconsIcon icon={ChevronLeftIcon} className="size-4" strokeWidth={2.2} />
              </button>

              <button
                type="button"
                onClick={goNext}
                onMouseEnter={() => setHovering(false)}
                aria-label="Next product image"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 size-9 rounded-full bg-white/85 hover:bg-white border border-black/[0.08] shadow-xs backdrop-blur-md items-center justify-center text-neutral-800 cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-[opacity,transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95"
              >
                <HugeiconsIcon icon={ChevronRightIcon} className="size-4" strokeWidth={2.2} />
              </button>
            </>
          )}
          <Lens hovering={hovering} setHovering={setHovering} zoomFactor={1.5} lensSize={150} disabled={isMobile}>
            <motion.div
              className="flex h-full touch-pan-y"
              drag="x"
              dragElastic={0.18}
              dragMomentum={false}
              onDragStart={() => {
                if (singleTapTimerRef.current) {
                  clearTimeout(singleTapTimerRef.current)
                  singleTapTimerRef.current = null
                }
                lastTapTimeRef.current = 0
                const rebased = rebaseIfAtClone()
                if (rebased !== trackIndex) {
                  skipNextAnimateRef.current = true
                  setTrackIndex(rebased)
                }
                setIsDragging(true)
                didDragRef.current = true
              }}
              onDragEnd={(e, info) => {
                setIsDragging(false)
                setTimeout(() => {
                  didDragRef.current = false
                }, 50)
                if (totalImages <= 1) return

                const containerWidth = containerRef.current?.offsetWidth || 1
                const offset = info.offset.x
                const velocity = info.velocity.x

                let step = 0
                if (Math.abs(velocity) > 320) {
                  step = velocity > 0 ? -1 : 1
                } else if (Math.abs(offset) > containerWidth * 0.18) {
                  step = offset > 0 ? -1 : 1
                }

                if (step === 1) {
                  goNext()
                } else if (step === -1) {
                  goPrev()
                }
              }}
              onClick={() => {
                if (!isMobile || didDragRef.current) return
                const now = Date.now()
                if (now - lastTapTimeRef.current < 280) {
                  if (singleTapTimerRef.current) {
                    clearTimeout(singleTapTimerRef.current)
                    singleTapTimerRef.current = null
                  }
                  lastTapTimeRef.current = 0
                  setHeartBurstKey((k) => k + 1)
                  if (heartBurstTimerRef.current) clearTimeout(heartBurstTimerRef.current)
                  heartBurstTimerRef.current = setTimeout(() => {
                    setHeartBurstKey(0)
                  }, 700)
                  window.dispatchEvent(new CustomEvent('productDoubleTapWishlist'))
                } else {
                  lastTapTimeRef.current = now
                  singleTapTimerRef.current = setTimeout(() => {
                    singleTapTimerRef.current = null
                    setZoomScale(1)
                    setZoomOpen(true)
                  }, 280)
                }
              }}
              style={{ x }}
            >
              {extendedImages.map((image, extIdx) => {
                const isActiveSlide =
                  totalImages > 1 ? extIdx === trackIndex : extIdx === 0
                return (
                  <div
                    key={`${image.id}-${extIdx}`}
                    data-active-slide={isActiveSlide ? 'true' : undefined}
                    className="shrink-0 w-full h-full flex items-center justify-center bg-white"
                  >
                    <Image
                      src={image.url}
                      alt={image.altText || productTitle || `Product image ${extIdx + 1}`}
                      width={image.width}
                      height={image.height}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="max-w-full max-h-full object-contain select-none pointer-events-none"
                      draggable={false}
                      priority={extIdx === 1 || (totalImages <= 1 && extIdx === 0)}
                      fetchPriority={extIdx === 1 || (totalImages <= 1 && extIdx === 0) ? 'high' : undefined}
                      loading="eager"
                      decoding={extIdx <= 1 ? 'sync' : 'async'}
                    />
                  </div>
                )
              })}
            </motion.div>
          </Lens>

          {/* Mobile-Only Double-Tap Heart Burst */}
          <AnimatePresence>
            {isMobile && heartBurstKey > 0 && (
              <motion.div
                key={heartBurstKey}
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 1, scale: 2.15 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 22,
                }}
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center sm:hidden"
                aria-hidden="true"
              >
                <div className="size-16  flex items-center justify-center">
                  <HugeiconsIcon
                    icon={FavouriteIcon}
                    className="size-8 fill-[#e11d48] text-[#e11d48]"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dot Indicators — mobile only, hidden on sm+ where thumbnails are sufficient */}
        {images.length > 1 && (
          <div className="flex justify-center items-center gap-1.5 py-1 sm:hidden">
            {images.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => goToIndex(i)}
                animate={i === index ? 'active' : 'inactive'}
                variants={{
                  active: { width: 20, backgroundColor: '#000' },
                  inactive: { width: 8, backgroundColor: '#d1d5db' },
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="h-2 rounded-full"
                aria-label={`Go to image ${i + 1}`}
              />
            ))}
          </div>
        )}

        {/* Thumbnails */}
        {images.length > 1 && (
          <div
            ref={thumbnailsRef}
            className="overflow-x-auto scrollbar-hide touch-pan-x snap-x snap-proximity sm:snap-none"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="flex gap-2 h-12 sm:h-16 pb-2 mx-auto" style={{ width: 'fit-content' }}>
              {images.map((image, i) => (
                <motion.button
                  key={image.id}
                  onClick={() => goToIndex(i)}
                  initial={false}
                  animate={i === index ? 'active' : 'inactive'}
                  variants={{
                    active: {
                      opacity: 1,
                    },
                    inactive: {
                      opacity: 0.6,
                    },
                  }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className={`relative shrink-0 w-14 sm:w-16 h-full overflow-hidden border-2 transition-colors ${i === index ? 'border-neutral-900' : 'border-transparent hover:border-gray-300'
                    }`}
                >
                  <Image
                    src={image.url}
                    alt={image.altText || `${productTitle} thumbnail ${i + 1}`}
                    width={100}
                    height={64}
                    className="w-full h-full object-cover pointer-events-none select-none"
                  />
                </motion.button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Fullscreen Image Zoom Modal */}
      {zoomOpen && images[index] && (
        <div
          className="fixed inset-0 z-50 bg-white flex flex-col sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Product image zoom"
        >
          {/* Top Controls */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 shrink-0">
            <span className="text-xs font-medium text-neutral-600 tabular-nums">
              {index + 1} / {totalImages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomScale((s) => Math.max(1, Number((s - 0.5).toFixed(1))))}
                disabled={zoomScale <= 1}
                aria-label="Zoom out"
                className="size-9 rounded-[10px] border border-neutral-200 bg-white flex items-center justify-center text-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                <HugeiconsIcon icon={SearchMinusIcon} className="size-4" />
              </button>
              <span className="text-xs font-medium text-neutral-800 min-w-10 text-center tabular-nums">
                {zoomScale.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={() => setZoomScale((s) => Math.min(3, Number((s + 0.5).toFixed(1))))}
                disabled={zoomScale >= 3}
                aria-label="Zoom in"
                className="size-9 rounded-[10px] border border-neutral-200 bg-white flex items-center justify-center text-neutral-800 disabled:opacity-40 cursor-pointer"
              >
                <HugeiconsIcon icon={SearchAddIcon} className="size-4" />
              </button>
              {zoomScale > 1 && (
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  aria-label="Reset zoom"
                  className="size-9 rounded-[10px] border border-neutral-200 bg-white flex items-center justify-center text-neutral-800 cursor-pointer"
                >
                  <HugeiconsIcon icon={RotateLeft01Icon} className="size-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setZoomOpen(false)
                  setZoomScale(1)
                }}
                aria-label="Close image zoom"
                className="size-9 rounded-[10px] border border-neutral-200 bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] flex items-center justify-center ml-1 cursor-pointer transition-colors"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
              </button>
            </div>
          </div>

          {/* Zoomable Image Area */}
          <div
            className="flex-1 overflow-auto flex p-4 bg-white touch-pan-x touch-pan-y"
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                zoomSwipeStartRef.current = null
                const dx = e.touches[0].clientX - e.touches[1].clientX
                const dy = e.touches[0].clientY - e.touches[1].clientY
                pinchStartDistRef.current = Math.hypot(dx, dy)
                pinchStartScaleRef.current = zoomScale
              } else if (e.touches.length === 1 && zoomScale <= 1.01) {
                zoomSwipeStartRef.current = {
                  x: e.touches[0].clientX,
                  y: e.touches[0].clientY,
                }
              }
            }}
            onTouchMove={(e) => {
              if (e.touches.length === 2 && pinchStartDistRef.current) {
                const dx = e.touches[0].clientX - e.touches[1].clientX
                const dy = e.touches[0].clientY - e.touches[1].clientY
                const dist = Math.hypot(dx, dy)
                const next = Math.min(3, Math.max(1, pinchStartScaleRef.current * (dist / pinchStartDistRef.current)))
                setZoomScale(Number(next.toFixed(2)))
              }
            }}
            onTouchEnd={(e) => {
              pinchStartDistRef.current = null
              const start = zoomSwipeStartRef.current
              zoomSwipeStartRef.current = null
              if (!start || zoomScale > 1.01 || e.changedTouches.length !== 1) return

              const dx = e.changedTouches[0].clientX - start.x
              const dy = e.changedTouches[0].clientY - start.y

              // Swipe down to close fullscreen zoom
              if (dy > 80 && dy > Math.abs(dx) * 1.4) {
                setZoomOpen(false)
                setZoomScale(1)
                return
              }

              // Swipe left/right to switch product images
              if (totalImages > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
                if (dx < 0) {
                  goNext()
                } else {
                  goPrev()
                }
              }
            }}
            onDoubleClick={() => setZoomScale((s) => (s > 1 ? 1 : 2))}
          >
            <div
              className="m-auto shrink-0 transition-[width] duration-150 ease-out"
              style={{
                width: `${zoomScale * 100}%`,
              }}
            >
              <Image
                src={images[index].url}
                alt={images[index].altText || productTitle || `Product image ${index + 1}`}
                width={images[index].width}
                height={images[index].height}
                sizes="100vw"
                className="w-full h-auto object-contain select-none"
                draggable={false}
              />
            </div>
          </div>

          {/* Bottom Thumbnail Strip */}
          {totalImages > 1 && (
            <div className="border-t border-neutral-200 px-4 py-3 overflow-x-auto scrollbar-hide touch-pan-x snap-x snap-proximity shrink-0">
              <div className="flex gap-2 mx-auto" style={{ width: 'fit-content' }}>
                {images.map((image, i) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => {
                      goToIndex(i)
                      setZoomScale(1)
                    }}
                    className={`relative shrink-0 w-12 h-10 overflow-hidden border-2 transition-colors ${i === index ? 'border-neutral-900' : 'border-transparent opacity-60'
                      }`}
                  >
                    <Image
                      src={image.url}
                      alt={image.altText || `${productTitle} thumbnail ${i + 1}`}
                      width={64}
                      height={48}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

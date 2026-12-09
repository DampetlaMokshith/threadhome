'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, animate, useMotionValue } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronLeftIcon, ChevronRightIcon } from '@hugeicons/core-free-icons'
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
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
  const [index, setIndex] = useState<number>(0)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [hovering, setHovering] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [zoomScale, setZoomScale] = useState(1)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const thumbnailsRef = useRef<HTMLDivElement | null>(null)
  const didDragRef = useRef(false)
  const pinchStartDistRef = useRef<number | null>(null)
  const pinchStartScaleRef = useRef<number>(1)

  const x = useMotionValue(0)
  const totalImages = images?.length ?? 0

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

  const goPrev = useCallback(() => {
    setIndex((prev) => Math.max(0, prev - 1))
  }, [])

  const goNext = useCallback(() => {
    setIndex((prev) => Math.min(totalImages - 1, prev + 1))
  }, [totalImages])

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
    if (!isDragging && containerRef.current) {
      const containerWidth = containerRef.current.offsetWidth || 1
      const targetX = -index * containerWidth

      animate(x, targetX, {
        type: 'spring',
        stiffness: 300,
        damping: 30,
      })
    }
  }, [index, x, isDragging])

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
          className="group relative overflow-hidden bg-gray-50 aspect-[4/3]"
          ref={containerRef}
        >
          {totalImages > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                onMouseEnter={() => setHovering(false)}
                disabled={index === 0}
                aria-label="Previous product image"
                className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 size-9 rounded-full bg-white/85 hover:bg-white border border-black/[0.08] shadow-xs backdrop-blur-md items-center justify-center text-neutral-800 cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-0 disabled:pointer-events-none transition-[opacity,transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95"
              >
                <HugeiconsIcon icon={ChevronLeftIcon} className="size-4" strokeWidth={2.2} />
              </button>

              <button
                type="button"
                onClick={goNext}
                onMouseEnter={() => setHovering(false)}
                disabled={index === totalImages - 1}
                aria-label="Next product image"
                className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 size-9 rounded-full bg-white/85 hover:bg-white border border-black/[0.08] shadow-xs backdrop-blur-md items-center justify-center text-neutral-800 cursor-pointer opacity-0 group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-0 disabled:pointer-events-none transition-[opacity,transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95"
              >
                <HugeiconsIcon icon={ChevronRightIcon} className="size-4" strokeWidth={2.2} />
              </button>
            </>
          )}
          <Lens hovering={hovering} setHovering={setHovering} zoomFactor={1.5} lensSize={150} disabled={isMobile}>
            <motion.div
              className="flex h-full"
              drag="x"
              dragElastic={0.2}
              dragMomentum={false}
              onDragStart={() => {
                setIsDragging(true)
                didDragRef.current = true
              }}
              onDragEnd={(e, info) => {
                setIsDragging(false)
                setTimeout(() => {
                  didDragRef.current = false
                }, 50)
                const containerWidth = containerRef.current?.offsetWidth || 1
                const offset = info.offset.x
                const velocity = info.velocity.x

                let newIndex = index

                // If fast swipe, use velocity
                if (Math.abs(velocity) > 500) {
                  newIndex = velocity > 0 ? index - 1 : index + 1
                }
                // Otherwise use offset threshold (30% of container width)
                else if (Math.abs(offset) > containerWidth * 0.3) {
                  newIndex = offset > 0 ? index - 1 : index + 1
                }

                // Clamp index
                newIndex = Math.max(0, Math.min(images.length - 1, newIndex))
                setIndex(newIndex)
              }}
              onClick={() => {
                if (isMobile && !didDragRef.current) {
                  setZoomScale(1)
                  setZoomOpen(true)
                }
              }}
              style={{ x }}
            >
              {images.map((image, imgIndex) => (
                <div
                  key={image.id}
                  data-active-slide={imgIndex === index ? 'true' : undefined}
                  className="shrink-0 w-full h-full flex items-center justify-center"
                >
                  <Image
                    src={image.url}
                    alt={image.altText || productTitle || `Product image ${imgIndex + 1}`}
                    width={image.width}
                    height={image.height}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="max-w-full max-h-full object-contain select-none pointer-events-none"
                    draggable={false}
                    priority={imgIndex === 0}
                    fetchPriority={imgIndex === 0 ? 'high' : undefined}
                    loading={imgIndex === 0 ? 'eager' : 'lazy'}
                    decoding={imgIndex === 0 ? 'sync' : 'async'}
                  />
                </div>
              ))}
            </motion.div>
          </Lens>
        </div>

        {/* Dot Indicators — mobile only, hidden on sm+ where thumbnails are sufficient */}
        {images.length > 1 && (
          <div className="flex justify-center items-center gap-1.5 py-1 sm:hidden">
            {images.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => setIndex(i)}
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
            className="overflow-x-auto scrollbar-hide"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="flex gap-2 h-12 sm:h-16 pb-2 mx-auto" style={{ width: 'fit-content' }}>
              {images.map((image, i) => (
                <motion.button
                  key={image.id}
                  onClick={() => setIndex(i)}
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
                <ZoomOut className="size-4" />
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
                <ZoomIn className="size-4" />
              </button>
              {zoomScale > 1 && (
                <button
                  type="button"
                  onClick={() => setZoomScale(1)}
                  aria-label="Reset zoom"
                  className="size-9 rounded-[10px] border border-neutral-200 bg-white flex items-center justify-center text-neutral-800 cursor-pointer"
                >
                  <RotateCcw className="size-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setZoomOpen(false)
                  setZoomScale(1)
                }}
                aria-label="Close image zoom"
                className="size-9 rounded-[10px] border border-neutral-200 bg-neutral-900 text-white flex items-center justify-center ml-1 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Zoomable Image Area */}
          <div
            className="flex-1 overflow-auto flex p-4 bg-white touch-pan-x touch-pan-y"
            onTouchStart={(e) => {
              if (e.touches.length === 2) {
                const dx = e.touches[0].clientX - e.touches[1].clientX
                const dy = e.touches[0].clientY - e.touches[1].clientY
                pinchStartDistRef.current = Math.hypot(dx, dy)
                pinchStartScaleRef.current = zoomScale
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
            onTouchEnd={() => {
              pinchStartDistRef.current = null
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
            <div className="border-t border-neutral-200 px-4 py-3 overflow-x-auto scrollbar-hide shrink-0">
              <div className="flex gap-2 mx-auto" style={{ width: 'fit-content' }}>
                {images.map((image, i) => (
                  <button
                    key={image.id}
                    type="button"
                    onClick={() => {
                      setIndex(i)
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

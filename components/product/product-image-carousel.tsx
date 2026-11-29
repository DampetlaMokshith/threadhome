'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, animate, useMotionValue } from 'framer-motion'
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

const FULL_WIDTH_PX = 120
const COLLAPSED_WIDTH_PX = 35
const GAP_PX = 2
const MARGIN_PX = 2

export function ProductImageCarousel({ images, productTitle }: ProductImageCarouselProps) {
  const [index, setIndex] = useState<number>(0)
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [hovering, setHovering] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const thumbnailsRef = useRef<HTMLDivElement | null>(null)

  const x = useMotionValue(0)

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
        <div data-product-main-image="true" className="relative overflow-hidden bg-gray-50 aspect-square sm:aspect-[4/3]" ref={containerRef}>
          <Lens hovering={hovering} setHovering={setHovering} zoomFactor={1.5} lensSize={150}>
          <motion.div
            className="flex"
            drag="x"
            dragElastic={0.2}
            dragMomentum={false}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={(e, info) => {
              setIsDragging(false)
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
            style={{ x }}
          >
            {images.map((image, imgIndex) => (
              <div key={image.id} className="shrink-0 w-full h-full flex items-center justify-center">
                <Image
                  src={image.url}
                  alt={image.altText || productTitle || `Product image ${imgIndex + 1}`}
                  width={image.width}
                  height={image.height}
                  className="max-w-full max-h-full object-contain select-none pointer-events-none"
                  draggable={false}
                  priority={imgIndex === 0}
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
                  active:   { width: 20, backgroundColor: '#000' },
                  inactive: { width:  8, backgroundColor: '#d1d5db' },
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
            className="overflow-x-auto scrollbar-hide flex justify-center"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="flex gap-2 h-12 sm:h-16 pb-2" style={{ width: 'fit-content' }}>
              {images.map((image, i) => (
                <motion.button
                  key={image.id}
                  onClick={() => setIndex(i)}
                  initial={false}
                  animate={i === index ? 'active' : 'inactive'}
                  variants={{
                    active: {
                      width: 100,
                      opacity: 1,
                      scale: 1,
                    },
                    inactive: {
                      width: 50,
                      opacity: 0.6,
                      scale: 0.95,
                    },
                  }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className={`relative shrink-0 h-full overflow-hidden border-2 transition-colors ${
                    i === index ? 'border-neutral-900' : 'border-transparent hover:border-gray-300'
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
    </div>
  )
}

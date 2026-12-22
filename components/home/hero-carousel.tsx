'use client'

import { useState, useEffect, useCallback, useRef, memo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { sound } from '@/lib/sound'

interface HeroSlide {
  id: number
  type: 'image' | 'video'
  src: string
  poster?: string
  alt: string
  caption: string
  href: string
  cta: string
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 1,
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp',
    alt: 'ThreadHome flagship smart TVs and home appliances showcase',
    caption: 'Living Room · 4K Neo QLED & OLED',
    href: '/categories/television',
    cta: 'Shop Televisions',
  },
  {
    id: 2,
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero3.webp',
    alt: 'Energy-efficient inverter refrigerators and laundry appliances at ThreadHome',
    caption: 'Kitchen · Convertible Inverter Cooling',
    href: '/categories/refrigerator',
    cta: 'Shop Cooling',
  },
  {
    id: 3,
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero2.jpg',
    alt: 'Modern living room featuring 4K OLED television and consumer electronics',
    caption: 'Architectural Interiors · Quiet Utility',
    href: '/products',
    cta: 'Browse All',
  },
  {
    id: 4,
    type: 'video',
    src: 'https://res.cloudinary.com/awi6am1f/video/upload/f_auto,q_auto/v1797006617/threadhomehero4.webm',
    poster: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp',
    alt: 'ThreadHome flagship appliance showcase video',
    caption: 'Studio Film · Hardware in Motion',
    href: '/products',
    cta: 'Explore Lineup',
  },
]

const VideoSlide = memo(function VideoSlide({
  src,
  poster,
  isActive,
  onVideoEnd,
}: {
  src: string
  poster?: string
  isActive: boolean
  onVideoEnd?: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (isActive) {
      video.play().catch(() => {})
    } else {
      video.pause()
      video.currentTime = 0
    }
  }, [isActive])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !onVideoEnd) return
    const handleEnded = () => {
      if (isActive) onVideoEnd()
    }
    video.addEventListener('ended', handleEnded)
    return () => video.removeEventListener('ended', handleEnded)
  }, [isActive, onVideoEnd])

  return (
    <video
      ref={videoRef}
      className="absolute inset-0 w-full h-full object-cover"
      muted
      playsInline
      poster={poster}
      preload="metadata"
    >
      <source src={src} type="video/webm" />
    </video>
  )
})

export function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0)

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length)
  }, [])

  useEffect(() => {
    const slide = HERO_SLIDES[currentSlide]
    if (slide.type === 'video') return
    const timer = setInterval(nextSlide, 6000)
    return () => clearInterval(timer)
  }, [currentSlide, nextSlide])

  const activeSlide = HERO_SLIDES[currentSlide]

  return (
    <section className="relative w-full overflow-hidden bg-[#fafaf9] font-switzer pt-5 pb-10 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
      {/* Subtle architectural background grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 max-w-7xl mx-auto grid grid-cols-4 sm:grid-cols-6 px-4 sm:px-6 lg:px-8"
      >
        <div className="border-l border-black/[0.035] h-full" />
        <div className="border-l border-black/[0.035] h-full" />
        <div className="border-l border-black/[0.035] h-full" />
        <div className="border-l border-black/[0.035] h-full border-r sm:border-r-0" />
        <div className="hidden sm:block border-l border-black/[0.035] h-full" />
        <div className="hidden sm:block border-l border-r border-black/[0.035] h-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Editorial Headline & CTAs */}
        <div className="text-center max-w-3xl mx-auto">
          

          <h1 className="text-[clamp(2.15rem,5.2vw,3.9rem)] font-medium tracking-[-0.035em] leading-[1.05] text-foreground text-balance">
            Appliances crafted for quiet, modern living.
          </h1>
          <p className="mt-3.5 sm:mt-4 text-[15px] sm:text-base text-[#5e5c57] leading-relaxed max-w-xl mx-auto">
            Flagship 4K OLED televisions, inverter refrigerators, and precision laundry systems — delivered insured across India with a 2-year warranty.
          </p>

          <div className="mt-5 sm:mt-7 grid grid-cols-2 sm:inline-flex sm:items-center sm:justify-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            <Link
              href="/products"
              onClick={() => sound.tap()}
              className="min-h-[44px] rounded-[10px] bg-[#27272a] hover:bg-[#3f3f46] text-[#f5f5f5] px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-colors active:scale-[0.98] shadow-xs"
            >
              <span>Shop Collection</span>
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-4 shrink-0" />
            </Link>
            <Link
              href="/categories"
              onClick={() => sound.tap()}
              className="min-h-[44px] rounded-[10px] bg-[#f5f3f0] hover:bg-[#ebe8e3] border border-black/[0.06] text-foreground px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-medium inline-flex items-center justify-center transition-colors active:scale-[0.98] truncate"
            >
              Categories
            </Link>
          </div>
        </div>

        {/* Wide Cinematic Media Showcase */}
        <div className="mt-8 sm:mt-10 lg:mt-12">
          <div className="relative aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9] w-full overflow-hidden rounded-[20px] sm:rounded-[28px] bg-[#27272a] border border-black/[0.08] shadow-[0_28px_70px_-28px_rgba(20,21,23,0.32)]">
            {activeSlide.type === 'video' ? (
              <VideoSlide
                src={activeSlide.src}
                poster={activeSlide.poster}
                isActive={true}
                onVideoEnd={nextSlide}
              />
            ) : (
              <Image
                key={activeSlide.id}
                src={activeSlide.src}
                alt={activeSlide.alt}
                fill
                className="object-cover"
                priority={currentSlide === 0}
                fetchPriority={currentSlide === 0 ? 'high' : undefined}
                sizes="(max-width: 1280px) 100vw, 1280px"
                quality={80}
              />
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/20 to-transparent"
            />

            <div className="absolute inset-x-3 sm:inset-x-5 bottom-3 sm:bottom-5 z-10 flex items-center justify-between gap-2">
              <Link
                href={activeSlide.href}
                onClick={() => sound.tap()}
                className="rounded-full bg-white/95 hover:bg-white backdrop-blur-md pl-3.5 pr-2.5 py-1.5 text-[11px] sm:text-xs font-medium text-foreground shadow-sm inline-flex items-center gap-2 max-w-[70%] transition-colors"
              >
                <span className="truncate">{activeSlide.caption}</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-neutral-500 border-l border-black/10 pl-2 shrink-0">
                  {activeSlide.cta}
                  <HugeiconsIcon icon={ArrowRight01Icon} className="size-3" />
                </span>
              </Link>

              <div
                className="flex items-center gap-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15 p-1.5"
                role="tablist"
                aria-label="Hero showcase scenes"
              >
                {HERO_SLIDES.map((slide, index) => {
                  const active = index === currentSlide
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show scene ${index + 1}: ${slide.caption}`}
                      onClick={() => {
                        sound.tap()
                        setCurrentSlide(index)
                      }}
                      className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                        active
                          ? 'w-5 bg-white'
                          : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

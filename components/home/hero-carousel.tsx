'use client'

import { useState, useEffect, useCallback, useRef, memo } from 'react'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  PauseIcon,
  PlayIcon,
} from '@hugeicons/core-free-icons'

interface HeroSlide {
  id: number
  type: 'image' | 'video'
  src: string
  poster?: string
  title: string
  subtitle: string
  description: string
}

const heroSlides: HeroSlide[] = [
  {
    id: 1,
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp',
    title: 'ThreadHome flagship smart TVs and home appliances showcase',
    subtitle: '',
    description: '',
  },
  {
    id: 2,
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero3.webp',
    title: 'Energy-efficient inverter refrigerators and laundry appliances at ThreadHome',
    subtitle: '',
    description: '',
  },
  {
    id: 3,
    type: 'image',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero2.jpg',
    title: 'Modern living room featuring 4K OLED television and consumer electronics',
    subtitle: '',
    description: '',
  },
  {
    id: 4,
    type: 'video',
    src: 'https://res.cloudinary.com/awi6am1f/video/upload/f_auto,q_auto/v1797006617/threadhomehero4.webm',
    poster: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp',
    title: 'ThreadHome flagship appliance showcase video',
    subtitle: '',
    description: '',
  },
  {
    id: 5,
    type: 'video',
    src: 'https://res.cloudinary.com/awi6am1f/video/upload/f_auto,q_auto/v1797006685/threadhomehero5.webm',
    poster: 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero3.webp',
    title: 'ThreadHome curated kitchen and living room electronics video',
    subtitle: '',
    description: '',
  }
]

// Memoized video component for performance
const VideoSlide = memo(function VideoSlide({ 
  src, 
  poster, 
  isActive,
  onVideoEnd
}: { 
  src: string
  poster?: string
  isActive: boolean
  onVideoEnd?: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current) {
      if (isActive) {
        videoRef.current.play().catch(() => {
          // Autoplay may be blocked
        })
      } else {
        videoRef.current.pause()
        videoRef.current.currentTime = 0
      }
    }
  }, [isActive])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handleEnded = () => {
      if (isActive && onVideoEnd) {
        onVideoEnd()
      }
    }

    video.addEventListener('ended', handleEnded)

    return () => {
      video.removeEventListener('ended', handleEnded)
    }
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
  const [isPaused, setIsPaused] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % heroSlides.length)
  }, [])

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
  }, [])

  const goToSlide = useCallback((index: number) => {
    setCurrentSlide(index)
  }, [])

  const handleVideoEnd = useCallback(() => {
    nextSlide()
  }, [nextSlide])

  // Auto-advance slides based on content type
  useEffect(() => {
    if (isPaused) return

    const currentSlideData = heroSlides[currentSlide]
    
    // Clear existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }

    // For videos, don't set interval - let video end handler advance
    if (currentSlideData.type === 'video') {
      return
    }

    // For images, use standard 6 second duration
    intervalRef.current = setInterval(nextSlide, 6000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isPaused, currentSlide, nextSlide])

  const currentSlideData = heroSlides[currentSlide]

  return (
    <section className="relative w-full h-[calc(100vh-60px)] min-h-[500px] overflow-hidden bg-black">
      {/* Background Slides (SSR Slide 0 paints immediately for optimal LCP) */}
      <div className="absolute inset-0">
        {currentSlideData.type === 'video' ? (
          <VideoSlide
            src={currentSlideData.src}
            poster={currentSlideData.poster}
            isActive={true}
            onVideoEnd={handleVideoEnd}
          />
        ) : (
          <Image
            key={currentSlideData.id}
            src={currentSlideData.src}
            alt={currentSlideData.title}
            fill
            className="object-cover"
            priority={currentSlide === 0}
            fetchPriority={currentSlide === 0 ? 'high' : undefined}
            sizes="100vw"
            quality={75}
          />
        )}
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={prevSlide}
        className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-300 group"
        aria-label="Previous slide"
      >
        <HugeiconsIcon icon={ChevronLeftIcon} className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
      </button>
      <button
        onClick={nextSlide}
        className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-300 group"
        aria-label="Next slide"
      >
        <HugeiconsIcon icon={ChevronRightIcon} className="h-6 w-6 text-white group-hover:scale-110 transition-transform" />
      </button>

      {/* Pause/Play Button */}
      <button
        onClick={() => setIsPaused(!isPaused)}
        className="absolute right-4 sm:right-8 top-8 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm transition-all duration-300"
        aria-label={isPaused ? 'Play slideshow' : 'Pause slideshow'}
      >
        {isPaused ? (
          <HugeiconsIcon icon={PlayIcon} className="h-5 w-5 text-white" />
        ) : (
          <HugeiconsIcon icon={PauseIcon} className="h-5 w-5 text-white" />
        )}
      </button>

      {/* Slide Indicators */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
        {heroSlides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`h-2 rounded-full transition-all duration-300 ${
              index === currentSlide
                ? 'w-8 bg-white'
                : 'w-2 bg-white/50 hover:bg-white/70'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>

      {/* Announcement Marquee */}
      <div className="absolute bottom-0 left-0 right-0 z-20 bg-black/80 backdrop-blur-sm py-3 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center gap-8 mx-8">
              <span className="text-white/80 text-sm flex items-center gap-2">
                <span className="text-yellow-400" aria-hidden="true">★</span>
                FREE INSURED DELIVERY ACROSS INDIA
              </span>
              <span className="text-white/80 text-sm flex items-center gap-2">
                <span className="text-yellow-400" aria-hidden="true">★</span>
                COMPLIMENTARY 2-YEAR WARRANTY
              </span>
              <span className="text-white/80 text-sm flex items-center gap-2">
                <span className="text-yellow-400" aria-hidden="true">★</span>
                7-DAY EASY RETURNS
              </span>
              <span className="text-white/80 text-sm flex items-center gap-2">
                <span className="text-yellow-400" aria-hidden="true">★</span>
                AUTHENTIC FLAGSHIP APPLIANCES
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

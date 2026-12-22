'use client'

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react'
import { motion, AnimatePresence, arc } from 'framer-motion'

export type FlightTarget = 'wishlist' | 'cart'
export type FlightObjectFit = 'cover' | 'contain'

export interface FlightTriggerData {
  sourceRect: DOMRect
  imageUrl: string
  productId: string
  title?: string
  target?: FlightTarget
  sourceElement?: Element | null
  objectFit?: FlightObjectFit
}

interface ActiveFlight {
  id: string
  imageUrl: string
  target: FlightTarget
  objectFit: FlightObjectFit
  startX: number
  startY: number
  startWidth: number
  startHeight: number
  targetX: number
  targetY: number
  targetScale: number
  direction: 'cw' | 'ccw'
}

function resolveCachedFlightImage(
  sourceElement: Element | null | undefined,
  fallbackUrl: string
): { src: string; imgEl: HTMLImageElement | null } {
  if (!sourceElement) return { src: fallbackUrl, imgEl: null }
  const imgEl =
    (sourceElement.querySelector('[data-active-slide="true"] img') as HTMLImageElement | null) ||
    (sourceElement.querySelector('img') as HTMLImageElement | null)

  const cachedSrc = imgEl?.currentSrc || imgEl?.getAttribute('src') || ''
  return {
    src: cachedSrc || fallbackUrl,
    imgEl,
  }
}

async function waitForDecodedImage(
  src: string,
  domImg: HTMLImageElement | null
): Promise<void> {
  if (!src) return
  if (domImg && domImg.complete && domImg.naturalWidth > 0 && (domImg.currentSrc || domImg.src) === src) {
    if (typeof domImg.decode === 'function') {
      await Promise.race([
        domImg.decode().catch(() => {}),
        new Promise<void>((r) => setTimeout(r, 80)),
      ])
    }
    return
  }

  await new Promise<void>((resolve) => {
    const probe = new window.Image()
    const timer = window.setTimeout(() => resolve(), 250)
    const done = () => {
      window.clearTimeout(timer)
      resolve()
    }
    probe.onload = () => {
      if (typeof probe.decode === 'function') {
        probe.decode().then(done, done)
      } else {
        done()
      }
    }
    probe.onerror = done
    probe.src = src
    if (probe.complete && probe.naturalWidth > 0) {
      if (typeof probe.decode === 'function') {
        probe.decode().then(done, done)
      } else {
        done()
      }
    }
  })
}

interface WishlistFlightContextType {
  triggerFlight: (data: FlightTriggerData) => void
}

const WishlistFlightContext = createContext<WishlistFlightContextType | null>(null)

export function useWishlistFlight() {
  const context = useContext(WishlistFlightContext)
  return context || { triggerFlight: triggerWishlistFlightGlobal }
}

export const useFlightAnimation = useWishlistFlight

export function triggerWishlistFlightGlobal(data: FlightTriggerData) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<FlightTriggerData>('triggerWishlistFlight', {
        detail: { ...data, target: data.target || 'wishlist' },
      })
    )
  }
}

export function triggerCartFlightGlobal(data: Omit<FlightTriggerData, 'target'>) {
  triggerWishlistFlightGlobal({ ...data, target: 'cart' })
}

export function WishlistFlightProvider({ children }: { children: ReactNode }) {
  const [flights, setFlights] = useState<ActiveFlight[]>([])

  const triggerFlight = useCallback((data: FlightTriggerData) => {
    if (typeof window === 'undefined') return

    const target: FlightTarget = data.target || 'wishlist'

    // Honor user accessibility preference for reduced motion
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (prefersReducedMotion) {
      const eventName = target === 'cart' ? 'cartParticleLanded' : 'wishlistParticleLanded'
      window.dispatchEvent(new CustomEvent(eventName, { detail: data }))
      return
    }

    // Locate the destination button in the navbar (beside the search bar)
    const targetElement =
      target === 'cart'
        ? document.getElementById('navbar-cart-button') ||
          document.querySelector('[data-navbar-cart-target="true"]')
        : document.getElementById('navbar-wishlist-button') ||
          document.querySelector('[data-navbar-wishlist-target="true"]')

    const targetRect = targetElement
      ? targetElement.getBoundingClientRect()
      : {
          left: target === 'cart' ? window.innerWidth / 2 + 130 : window.innerWidth / 2 - 20,
          top: 16,
          width: 40,
          height: 40,
        }

    const { sourceRect, imageUrl, productId, sourceElement, objectFit = 'cover' } = data
    const { src: resolvedSrc, imgEl: domImg } = resolveCachedFlightImage(sourceElement, imageUrl)

    const launchFlight = () => {
      const startWidth = sourceRect.width
      const startHeight = sourceRect.height
      const startX = sourceRect.left
      const startY = sourceRect.top

      const startCenterX = startX + startWidth / 2
      const targetCenterX = targetRect.left + targetRect.width / 2
      const targetCenterY = targetRect.top + targetRect.height / 2

      const deltaX = targetCenterX - startCenterX

      // Target translation so the center of the scaled image lands right on the target center
      const targetX = targetCenterX - startWidth / 2
      const targetY = targetCenterY - startHeight / 2

      // Target scale down to ~36px square thumbnail on landing
      const targetScale = Math.max(0.08, Math.min(36 / Math.max(startWidth, 1), 0.16))

      // Mathematical arc direction:
      // Moving right (deltaX >= 0) with 'cw' arcs upward into the sky.
      // Moving left (deltaX < 0) with 'ccw' arcs upward into the sky.
      const direction: 'cw' | 'ccw' = deltaX >= 0 ? 'cw' : 'ccw'

      const newFlight: ActiveFlight = {
        id: `${productId}-${target}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        imageUrl: resolvedSrc,
        target,
        objectFit,
        startX,
        startY,
        startWidth,
        startHeight,
        targetX,
        targetY,
        targetScale,
        direction,
      }

      setFlights((prev) => [...prev, newFlight])
    }

    // Fast synchronous path when the cached DOM <img> is already loaded & ready
    if (domImg && domImg.complete && domImg.naturalWidth > 0) {
      launchFlight()
    } else {
      waitForDecodedImage(resolvedSrc, domImg).then(launchFlight)
    }
  }, [])

  // Listen to global flight events
  useEffect(() => {
    const handleGlobalTrigger = (e: Event) => {
      const customEvent = e as CustomEvent<FlightTriggerData>
      if (customEvent.detail) {
        triggerFlight(customEvent.detail)
      }
    }

    window.addEventListener('triggerWishlistFlight', handleGlobalTrigger)
    return () => window.removeEventListener('triggerWishlistFlight', handleGlobalTrigger)
  }, [triggerFlight])

  const handleFlightComplete = useCallback((flight: ActiveFlight) => {
    // Notify the navbar button to play landing impact animation
    if (typeof window !== 'undefined') {
      const eventName = flight.target === 'cart' ? 'cartParticleLanded' : 'wishlistParticleLanded'
      window.dispatchEvent(new CustomEvent(eventName, { detail: { flightId: flight.id } }))
    }

    setFlights((prev) => prev.filter((f) => f.id !== flight.id))
  }, [])

  return (
    <WishlistFlightContext.Provider value={{ triggerFlight }}>
      {children}

      {/* Global Flying Overlay */}
      <div
        className="fixed inset-0 pointer-events-none z-[99999] overflow-hidden"
        aria-hidden="true"
      >
        <AnimatePresence>
          {flights.map((flight) => (
            <motion.div
              key={flight.id}
              initial={{
                x: flight.startX,
                y: flight.startY,
                scale: 1,
                opacity: 1,
                borderRadius: 10,
                boxShadow:
                  '0 12px 32px -4px rgba(0, 0, 0, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.08)',
              }}
              animate={{
                x: flight.targetX,
                y: flight.targetY,
                scale: flight.targetScale,
                borderRadius: 10,
                opacity: [1, 1, 1, 0.85, 0],
                boxShadow:
                  '0 20px 45px -4px rgba(0, 0, 0, 0.32), 0 0 0 1.5px rgba(255, 255, 255, 0.9)',
              }}
              transition={{
                duration: 1.85, // Slower, unhurried travel toward navbar target
                ease: [0.22, 1, 0.36, 1], // Emil Kowalski custom ease-out curve
                path: arc({
                  strength: 0.38,
                  direction: flight.direction,
                  rotate: 0.08, // Subtle square tilt without losing posture
                  peak: 0.48,
                }),
              }}
              onAnimationComplete={() => handleFlightComplete(flight)}
              className="fixed top-0 left-0 overflow-hidden will-change-transform shadow-2xl rounded-[10px] bg-white border border-black/10"
              style={{
                width: flight.startWidth,
                height: flight.startHeight,
                transformOrigin: '50% 50%',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={flight.imageUrl}
                alt=""
                loading="eager"
                decoding="sync"
                className={`w-full h-full rounded-[10px] ${
                  flight.objectFit === 'contain' ? 'object-contain bg-white' : 'object-cover'
                }`}
                draggable={false}
              />
              {/* Subtle inner sheen and highlight maintaining rounded-10px border */}
              <div className="absolute inset-0 ring-1 ring-inset ring-white/30 rounded-[10px] pointer-events-none bg-gradient-to-tr from-black/5 via-transparent to-white/15" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </WishlistFlightContext.Provider>
  )
}

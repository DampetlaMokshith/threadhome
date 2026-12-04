'use client'

import React, { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { CabinetIcon } from '@/components/icons/cabinet-icon'
import { TextMorph } from '@/components/ui/text-morph'
import { cn } from '@/lib/utils'

interface ActiveLayer {
  layer: 'logo' | 'text'
  box: {
    x: number
    y: number
    width: number
    height: number
  }
}

type Direction = 'left' | 'right' | 'top' | 'bottom'

const cornerPositions = [
  '-top-[3px] -left-[3px]',
  '-top-[3px] -right-[3px]',
  '-right-[3px] -bottom-[3px]',
  '-bottom-[3px] -left-[3px]',
]

const clipPaths: Record<Direction, string> = {
  left: 'inset(0% 100% 0% 0%)',
  right: 'inset(0% 0% 0% 100%)',
  top: 'inset(0% 0% 100% 0%)',
  bottom: 'inset(100% 0% 0% 0%)',
}

const fillVariants = {
  hidden: (dir: Direction) => ({
    clipPath: clipPaths[dir] || 'inset(0% 100% 0% 0%)',
  }),
  shown: {
    clipPath: 'inset(0% 0% 0% 0%)',
  },
}

function getDirectionFromCoords(
  clientX: number,
  clientY: number,
  el: HTMLElement
): Direction {
  const rect = el.getBoundingClientRect()
  const x = (clientX - (rect.left + rect.width / 2)) / (rect.width / 2 || 1)
  const y = (clientY - (rect.top + rect.height / 2)) / (rect.height / 2 || 1)
  return Math.abs(x) > Math.abs(y)
    ? x < 0
      ? 'left'
      : 'right'
    : y < 0
    ? 'top'
    : 'bottom'
}

function getPointerDirection(e: React.PointerEvent<HTMLElement>): Direction {
  return getDirectionFromCoords(e.clientX, e.clientY, e.currentTarget)
}

export interface VibrantBrandLogoProps {
  pathname?: string
  href?: string | null
  className?: string
  variant?: 'pill' | 'standalone'
  iconSize?: number
  showLabel?: boolean
  label?: string
  labelClassName?: string
}

export function VibrantBrandLogo({
  pathname = '/',
  href = '/',
  className,
  variant = 'pill',
  iconSize,
  showLabel = variant !== 'standalone',
  label = 'Home',
  labelClassName,
}: VibrantBrandLogoProps) {
  const isStandalone = variant === 'standalone'
  const isInteractiveOnly = href === null
  const iconDimension = iconSize || (isStandalone ? 32 : 24)
  const containerRef = useRef<HTMLElement>(null)
  const elementsRef = useRef<Record<string, HTMLElement | null>>({})
  const [activeLayer, setActiveLayer] = useState<ActiveLayer | null>(null)
  const [direction, setDirection] = useState<{ enter: Direction; exit: Direction }>({
    enter: 'left',
    exit: 'right',
  })
  const [reducedMotion, setReducedMotion] = useState(false)
  const touchMovedRef = useRef(false)
  const wasActiveOnTouchStartRef = useRef(false)
  const touchResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!isInteractiveOnly || !activeLayer) return
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveLayer(null)
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    return () => window.removeEventListener('pointerdown', handleOutside)
  }, [isInteractiveOnly, activeLayer])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(media.matches)
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [])

  const updateActiveLayer = (layerName: 'logo' | 'text') => {
    const container = containerRef.current
    const target = elementsRef.current[layerName]
    if (!container || !target) return

    const cRect = container.getBoundingClientRect()
    const tRect = target.getBoundingClientRect()

    setActiveLayer({
      layer: layerName,
      box: {
        x: tRect.left - cRect.left,
        y: tRect.top - cRect.top,
        width: tRect.width,
        height: tRect.height,
      },
    })
  }

  const registerLayer = (layerName: 'logo' | 'text') => ({
    ref: (el: HTMLElement | null) => {
      elementsRef.current[layerName] = el
    },
    onPointerEnter: () => updateActiveLayer(layerName),
  })

  const p = activeLayer && {
    left: activeLayer.box.x - 4,
    top: activeLayer.box.y - 3,
    width: activeLayer.box.width + 8,
    height: activeLayer.box.height + 6,
  }

  const logoFillStyle = activeLayer?.layer === 'logo' ? p : null
  const springConfig = reducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, bounce: 0.15, duration: 0.35 }

  const isActiveRoute = pathname === '/'

  const sharedClassName = cn(
    isStandalone
      ? 'relative inline-flex items-center justify-center rounded-[8px] p-1 select-none transition-transform active:scale-[0.98] z-20 shrink-0 text-black'
      : 'relative bg-[#f5f3f0] flex items-center gap-1.5 sm:gap-2.5 rounded-[10px] px-2 sm:px-3 h-10 text-sm shadow-xs border border-black/[0.03] select-none transition-transform active:scale-[0.98] z-20 shrink-0',
    !isStandalone && (isActiveRoute ? 'text-black' : 'text-neutral-700'),
    isInteractiveOnly && 'touch-none',
    className
  )

  const touchProps = isInteractiveOnly
    ? {
        onTouchStart: (e: React.TouchEvent<HTMLElement>) => {
          if (touchResetTimerRef.current) {
            clearTimeout(touchResetTimerRef.current)
            touchResetTimerRef.current = null
          }
          touchMovedRef.current = false
          wasActiveOnTouchStartRef.current = activeLayer !== null
          const touch = e.touches[0]
          if (touch && containerRef.current) {
            const dir = getDirectionFromCoords(touch.clientX, touch.clientY, containerRef.current)
            setDirection((prev) => ({ ...prev, enter: dir }))
          }
          updateActiveLayer('logo')
        },
        onTouchMove: (e: React.TouchEvent<HTMLElement>) => {
          touchMovedRef.current = true
          const touch = e.touches[0]
          if (!touch || !containerRef.current) return
          const rect = containerRef.current.getBoundingClientRect()
          const inside =
            touch.clientX >= rect.left &&
            touch.clientX <= rect.right &&
            touch.clientY >= rect.top &&
            touch.clientY <= rect.bottom
          if (inside) {
            if (!activeLayer) {
              const dir = getDirectionFromCoords(touch.clientX, touch.clientY, containerRef.current)
              setDirection((prev) => ({ ...prev, enter: dir }))
              updateActiveLayer('logo')
            }
          } else if (activeLayer) {
            const dir = getDirectionFromCoords(touch.clientX, touch.clientY, containerRef.current)
            setDirection((prev) => ({ ...prev, exit: dir }))
            setActiveLayer(null)
          }
        },
        onTouchEnd: (e: React.TouchEvent<HTMLElement>) => {
          const touch = e.changedTouches[0]
          if (touch && containerRef.current) {
            const dir = getDirectionFromCoords(touch.clientX, touch.clientY, containerRef.current)
            setDirection((prev) => ({ ...prev, exit: dir }))
          }
          if (touchMovedRef.current) {
            touchResetTimerRef.current = setTimeout(() => {
              setActiveLayer(null)
            }, 350)
          } else if (wasActiveOnTouchStartRef.current) {
            setActiveLayer(null)
          }
        },
      }
    : {}

  const content = (
    <>
      {/* Layer 1: Cabinet Icon */}
      <span
        {...registerLayer('logo')}
        onPointerEnter={(e) => {
          const dir = getPointerDirection(e)
          setDirection((prev) => ({ ...prev, enter: dir }))
          updateActiveLayer('logo')
        }}
        onPointerLeave={(e) => {
          const dir = getPointerDirection(e)
          setDirection((prev) => ({ ...prev, exit: dir }))
        }}
        className="inline-flex items-center justify-center relative z-10 cursor-pointer"
      >
        <CabinetIcon
          size={iconDimension}
          className={
            isStandalone
              ? 'text-black shrink-0'
              : 'size-6 sm:size-[26px] text-black shrink-0 translate-y-[-0.5px]'
          }
          style={isStandalone ? { width: iconDimension, height: iconDimension } : undefined}
          color="currentColor"
          doorColor="#939393"
        />
      </span>

      {/* Pill Divider & Layer 2: Text Label (Only when showLabel is true) */}
      {showLabel && (
        <>
          {!isStandalone && <div className="h-4 w-px bg-black/[0.08] relative z-10" />}
          {isStandalone && <div className="w-1.5 shrink-0" aria-hidden="true" />}
          <span
            {...registerLayer('text')}
            onPointerEnter={() => updateActiveLayer('text')}
            className={cn(
              'font-medium tracking-tight relative z-10 cursor-pointer',
              isStandalone ? 'text-sm' : 'text-xs sm:text-sm',
              labelClassName
            )}
          >
            {label}
          </span>
        </>
      )}

      {/* Directional Color Fill Overlay for Logo (Vibrant Design Replica - Black Theme) */}
      <AnimatePresence custom={direction.exit}>
        {logoFillStyle && (
          <motion.span
            key="logo-fill"
            aria-hidden="true"
            className="pointer-events-none absolute bg-black rounded-[6px] z-10 overflow-hidden"
            style={logoFillStyle}
            custom={direction.enter}
            variants={fillVariants}
            initial="hidden"
            animate="shown"
            exit="hidden"
            transition={
              reducedMotion ? { duration: 0 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {/* White counterpart of Cabinet Icon perfectly registered at +4px, +3px */}
            <span
              className="absolute inline-flex items-center justify-center text-white"
              style={{ left: 4, top: 3 }}
            >
              <CabinetIcon
                size={iconDimension}
                className={
                  isStandalone
                    ? 'shrink-0'
                    : 'size-6 sm:size-[26px] shrink-0 translate-y-[-0.5px]'
                }
                style={isStandalone ? { width: iconDimension, height: iconDimension } : undefined}
                color="#ffffff"
                doorColor="#ffffff"
                handleColor="#000000"
              />
            </span>
          </motion.span>
        )}
      </AnimatePresence>

      {/* Selection Bounding Box with Corner Resize Handles (Vibrant Design Replica - Black Theme) */}
      <AnimatePresence>
        {p && (
          <motion.span
            key="selection-box"
            aria-hidden="true"
            className="pointer-events-none absolute border border-black rounded-[2px] z-20"
            initial={{ opacity: 0, scale: 0.92, ...p }}
            animate={{ opacity: 1, scale: 1, ...p }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    ...springConfig,
                    opacity: { duration: 0.15, ease: 'easeOut' },
                    scale: { type: 'spring', bounce: 0.3, duration: 0.25 },
                  }
            }
          >
            {/* The 4 square resize handles on corners */}
            {cornerPositions.map((posClass, idx) => (
              <motion.span
                key={posClass}
                className={cn('absolute size-[5px] border border-black bg-white', posClass)}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : {
                        type: 'spring',
                        bounce: 0.4,
                        duration: 0.25,
                        delay: 0.06 + idx * 0.03,
                      }
                }
              />
            ))}
          </motion.span>
        )}
      </AnimatePresence>

      {/* Dimension Pill Badge (Vibrant Design Replica - Black Theme: e.g. "24 × 24", "40 × 16") */}
      <AnimatePresence>
        {activeLayer && p && (
          <motion.span
            key="dimension-badge"
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 rounded-[3px] bg-black px-1 py-px text-[9px] leading-3 font-medium tracking-normal whitespace-nowrap text-white tabular-nums z-30 shadow-xs"
            initial={{
              opacity: 0,
              y: -4,
              left: p.left + p.width / 2,
              top: p.top + p.height + 5,
            }}
            animate={{
              opacity: 1,
              y: 0,
              left: p.left + p.width / 2,
              top: p.top + p.height + 5,
            }}
            exit={{ opacity: 0, y: -4 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    ...springConfig,
                    opacity: { duration: 0.2, ease: 'easeOut', delay: 0.12 },
                    y: { duration: 0.2, ease: 'easeOut', delay: 0.12 },
                  }
            }
          >
            <span className="inline-flex items-center gap-[0.25em]">
              <TextMorph>{Math.round(activeLayer.box.width)}</TextMorph>
              <span className="opacity-80">×</span>
              <TextMorph>{Math.round(activeLayer.box.height)}</TextMorph>
            </span>
          </motion.span>
        )}
      </AnimatePresence>
    </>
  )

  if (isInteractiveOnly) {
    return (
      <div
        ref={containerRef as React.RefObject<HTMLDivElement>}
        aria-label="ThreadHome"
        onPointerLeave={() => setActiveLayer(null)}
        className={sharedClassName}
        {...touchProps}
      >
        {content}
      </div>
    )
  }

  return (
    <Link
      ref={containerRef as React.RefObject<HTMLAnchorElement>}
      href={href}
      aria-label="Home"
      onPointerLeave={() => setActiveLayer(null)}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) updateActiveLayer('logo')
      }}
      onBlur={() => setActiveLayer(null)}
      className={sharedClassName}
    >
      {content}
    </Link>
  )
}

export default VibrantBrandLogo


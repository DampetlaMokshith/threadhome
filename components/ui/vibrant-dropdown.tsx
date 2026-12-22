'use client'

import React, {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  useId,
  useCallback,
  type ReactNode,
} from 'react'
import Link from 'next/link'
import { animate, useMotionValue } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import { Tick01Icon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import { useSharedHoverIndicator } from '@/lib/use-shared-hover-indicator'

// Vibrant Design exact animation constants
const Z = 1.5 // Hairline inset offset
const DEFAULT_FILL = 'linear-gradient(#ffffff, #f7f7f8)'
const VIBRANT_SHADOW =
  'drop-shadow(0 0 0.5px rgb(0 0 0 / 0.3)) drop-shadow(0 1px 1px rgb(0 0 0 / 0.03)) drop-shadow(0 2px 4px rgb(0 0 0 / 0.04))'
const VIBRANT_SPRING = { type: 'spring' as const, visualDuration: 0.32, bounce: 0.28 }

// Linear interpolation helper
const lerp = (start: number, end: number, t: number) => start + (end - start) * t

/**
 * Calculates CSS clip-path inset with rounded corners matching Vibrant Design:
 * inset(top right bottom left round radius)
 */
function calculateClipPath(
  layerW: number,
  layerH: number,
  left: number,
  top: number,
  itemW: number,
  itemH: number,
  radius: number
): string {
  const r = Math.max(0, Math.min(radius, itemW / 2, itemH / 2))
  const fmt = (v: number) => `${v.toFixed(3)}px`
  const right = Math.max(0, layerW - left - itemW)
  const bottom = Math.max(0, layerH - top - itemH)
  return `inset(${fmt(top)} ${fmt(right)} ${fmt(bottom)} ${fmt(left)} round ${fmt(r)})`
}

export interface VibrantDropdownProps {
  /** The element that toggles the dropdown (e.g. profile circle avatar or sort button) */
  trigger: ReactNode
  /** Dropdown content or items */
  children: ReactNode
  /** Dropdown panel width in px (default: 220) */
  width?: number
  /** Alignment of dropdown relative to trigger ('end' = right-aligned, 'start' = left-aligned) */
  align?: 'end' | 'start'
  /** Trigger button dimensions */
  buttonWidth?: number
  buttonHeight?: number
  buttonRadius?: number
  /** Panel rounded corners (default: 14) */
  panelRadius?: number
  /** Gap between trigger button and panel in px (default: 8) */
  gap?: number
  /** Panel background fill (default: subtle white-to-light-gray gradient) */
  fill?: string
  /** Gooey fluid strength (default: 5; 0 to disable SVG filter) */
  gooStrength?: number
  /** Optional controlled open state */
  isOpen?: boolean
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void
  /** Additional container class */
  className?: string
  /** Additional panel class */
  panelClassName?: string
  /** Layer z-index (default: 30 for page elements; use 60 for navbar elements) */
  layerZIndex?: number
  /** Whether to close dropdown automatically on window scroll (default: false) */
  closeOnScroll?: boolean
  /** Hide the white backing pill & shadow behind the trigger when closed */
  hideClosedBackdrop?: boolean
}

export function VibrantDropdown({
  trigger,
  children,
  width = 220,
  align = 'end',
  buttonWidth = 32,
  buttonHeight = 32,
  buttonRadius = 16,
  panelRadius = 14,
  gap = 8,
  fill = DEFAULT_FILL,
  gooStrength = 5,
  isOpen: controlledOpen,
  onOpenChange,
  className,
  panelClassName,
  layerZIndex = 30,
  closeOnScroll = false,
  hideClosedBackdrop = false,
}: VibrantDropdownProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : internalOpen

  const uniqueId = useId().replace(/[:]/g, '')
  const filterId = `vibrant-goo-${uniqueId}`

  const containerRef = useRef<HTMLDivElement>(null)
  const panelBackdropRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuContentRef = useRef<HTMLDivElement>(null)
  const menuHoverIndicatorRef = useRef<HTMLSpanElement>(null)
  const contentMeasureRef = useRef<HTMLDivElement>(null)

  useSharedHoverIndicator({
    containerRef: menuContentRef,
    indicatorRef: menuHoverIndicatorRef,
    itemSelector: '[data-vibrant-dropdown-item]',
    enabled: isOpen,
    onTargetChange: (target, indicator) => {
      indicator.dataset.destructive =
        target.dataset.variant === 'destructive' ? 'true' : 'false'
    },
  })

  const [panelHeight, setPanelHeight] = useState<number>(120)

  // Motion progress: 0 = fully closed (at button), 1 = fully open (expanded to panel)
  const progress = useMotionValue(0)

  const setOpen = useCallback(
    (open: boolean) => {
      if (!isControlled) {
        setInternalOpen(open)
      }
      onOpenChange?.(open)
    },
    [isControlled, onOpenChange]
  )

  // Measure content height dynamically
  useLayoutEffect(() => {
    if (contentMeasureRef.current) {
      const measured = contentMeasureRef.current.scrollHeight
      if (measured > 20 && Math.abs(measured - panelHeight) > 1) {
        setPanelHeight(measured)
      }
    }
  }, [children, panelHeight])

  const panelTop = buttonHeight + gap
  const layerWidth = Math.max(buttonWidth, width)
  const layerHeight = panelTop + panelHeight

  // Compute clip path from progress (0 = button, 1 = panel)
  const getClipPathForProgress = useCallback(
    (t: number) => {
      // Panel target rectangle
      const panelRect = {
        x: align === 'end' ? layerWidth - width : 0,
        y: panelTop,
        w: width,
        h: panelHeight,
        r: panelRadius,
      }
      // Button source rectangle (inset by Z)
      const buttonRect = {
        x: (align === 'end' ? layerWidth - buttonWidth : 0) + Z,
        y: Z,
        w: buttonWidth - Z * 2,
        h: buttonHeight - Z * 2,
        r: buttonRadius - Z,
      }

      return calculateClipPath(
        layerWidth,
        layerHeight,
        lerp(buttonRect.x, panelRect.x, t),
        lerp(buttonRect.y, panelRect.y, t),
        lerp(buttonRect.w, panelRect.w, t),
        lerp(buttonRect.h, panelRect.h, t),
        lerp(buttonRect.r, panelRect.r, t)
      )
    },
    [align, layerWidth, width, panelTop, panelHeight, panelRadius, buttonWidth, buttonHeight, buttonRadius, layerHeight]
  )

  // Drive animation with spring when isOpen changes
  useEffect(() => {
    const controls = animate(progress, isOpen ? 1 : 0, VIBRANT_SPRING)
    return () => controls.stop()
  }, [isOpen, progress])

  // Update DOM styles on animation frames without triggering React re-renders
  useEffect(() => {
    // Initial sync
    const initialClip = getClipPathForProgress(progress.get())
    if (panelBackdropRef.current) panelBackdropRef.current.style.clipPath = initialClip
    if (menuRef.current) {
      menuRef.current.style.clipPath = initialClip
      const initialOpacity = Math.min(1, Math.max(0, (progress.get() - 0.65) / 0.35))
      menuRef.current.style.opacity = String(initialOpacity)
    }

    const unsubscribe = progress.on('change', (v) => {
      const clip = getClipPathForProgress(v)
      if (panelBackdropRef.current) {
        panelBackdropRef.current.style.clipPath = clip
      }
      if (menuRef.current) {
        menuRef.current.style.clipPath = clip
        // Vibrant Design signature opacity timing:
        // Items stay completely invisible until 65% expanded, then fade in rapidly as panel lands
        const opacity = Math.min(1, Math.max(0, (v - 0.65) / 0.35))
        menuRef.current.style.opacity = String(opacity)
      }
    })

    return () => unsubscribe()
  }, [progress, getClipPathForProgress])

  // Outside pointer click & Escape key listeners (Standard non-modal behavior: NEVER locks page scroll)
  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }

    const handleScroll = () => {
      if (closeOnScroll) {
        setOpen(false)
      }
    }

    window.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    if (closeOnScroll) {
      window.addEventListener('scroll', handleScroll, { passive: true })
    }

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
      if (closeOnScroll) {
        window.removeEventListener('scroll', handleScroll)
      }
    }
  }, [isOpen, setOpen, closeOnScroll])

  const initialClipPath = getClipPathForProgress(0)
  const buttonLeft = align === 'end' ? layerWidth - buttonWidth : 0

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-block select-none', className)}
      style={{ width: buttonWidth, height: buttonHeight }}
    >
      {/* Invisible off-screen element to accurately measure dynamic content height */}
      <div
        ref={contentMeasureRef}
        aria-hidden="true"
        className="invisible pointer-events-none fixed -top-[9999px] -left-[9999px] p-1.5"
        style={{ width }}
      >
        {children}
      </div>

      {/* The expanding dropdown layer */}
      <div
        className={cn(
          'pointer-events-none absolute top-0',
          align === 'end' ? 'right-0' : 'left-0'
        )}
        style={{ width: layerWidth, height: layerHeight, zIndex: layerZIndex }}
      >
        {/* SVG Gooey Fluid Filter */}
        {gooStrength > 0 && (
          <svg className="absolute size-0 pointer-events-none" aria-hidden="true">
            <defs>
              <filter id={filterId}>
                <feGaussianBlur in="SourceGraphic" stdDeviation={gooStrength} result="blur" />
                <feColorMatrix
                  in="blur"
                  mode="matrix"
                  values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10"
                  result="goo"
                />
                <feComposite in="SourceGraphic" in2="goo" operator="atop" />
              </filter>
            </defs>
          </svg>
        )}

        {/* Multi-tier Drop Shadow Container */}
        <div
          className={cn(
            'absolute inset-0 pointer-events-none transition-opacity duration-150',
            hideClosedBackdrop && !isOpen ? 'opacity-0' : 'opacity-100'
          )}
          style={{ filter: VIBRANT_SHADOW }}
        >
          <div
            className="absolute inset-0"
            style={{ filter: gooStrength > 0 ? `url(#${filterId})` : undefined }}
          >
            {/* Stationary button backing pill */}
            <div
              className="absolute"
              style={{
                left: buttonLeft + Z,
                top: Z,
                width: buttonWidth - Z * 2,
                height: buttonHeight - Z * 2,
                borderRadius: buttonRadius - Z,
                background: fill,
              }}
            />

            {/* Expanding / morphing panel backdrop */}
            <div
              ref={panelBackdropRef}
              className="absolute inset-0"
              style={{
                background: fill,
                clipPath: initialClipPath,
              }}
            />
          </div>
        </div>

        {/* Interactive Layer */}
        <div className="absolute inset-0">
          {/* Native Button Trigger Area */}
          <button
            type="button"
            className="pointer-events-auto absolute top-0 cursor-pointer flex items-center justify-center bg-transparent border-0 p-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-full"
            style={{
              [align === 'end' ? 'right' : 'left']: 0,
              width: buttonWidth,
              height: buttonHeight,
            }}
            onClick={() => setOpen(!isOpen)}
            aria-haspopup="menu"
            aria-expanded={isOpen}
          >
            {trigger}
          </button>

          {/* Menu Panel Content */}
          <div
            ref={menuRef}
            role="menu"
            className="absolute inset-0 overflow-hidden"
            style={{
              opacity: 0,
              clipPath: initialClipPath,
              pointerEvents: isOpen ? 'auto' : 'none',
            }}
          >
            <div
              ref={menuContentRef}
              className={cn(
                'absolute p-1.5 font-switzer',
                align === 'end' ? 'right-0' : 'left-0',
                panelClassName
              )}
              style={{
                top: panelTop,
                width,
                height: panelHeight,
              }}
            >
              <span
                ref={menuHoverIndicatorRef}
                aria-hidden="true"
                data-destructive="false"
                className="pointer-events-none absolute top-0 left-0 z-0 rounded-[8px] bg-neutral-100 data-[destructive=true]:bg-red-50 opacity-0 transition-colors duration-150 will-change-[transform,width,height]"
              />
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Dropdown Header Component (e.g. "Signed in as ...")
 */
export function VibrantDropdownHeader({
  label = 'Signed in as',
  value,
  className,
}: {
  label?: string
  value: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'px-2.5 py-2 text-xs font-normal text-muted-foreground border-b border-black/[0.06] mb-1 select-none',
        className
      )}
    >
      <span className="text-[11px] uppercase tracking-wider text-neutral-400 font-normal block">
        {label}
      </span>
      <span className="text-[13px] font-normal text-foreground truncate block mt-0.5">
        {value}
      </span>
    </div>
  )
}

/**
 * Dropdown Item Component with Vibrant Design's signature hover state, active checkmark, and typography
 */
export interface VibrantDropdownItemProps {
  children: ReactNode
  active?: boolean
  onClick?: () => void
  href?: string
  variant?: 'default' | 'destructive'
  className?: string
  icon?: ReactNode
  /** Font weight for item text: 'normal' (400) or 'medium' (500) (default: 'medium') */
  fontWeight?: 'normal' | 'medium'
}

export function VibrantDropdownItem({
  children,
  active = false,
  onClick,
  href,
  variant = 'default',
  className,
  icon,
  fontWeight = 'medium',
}: VibrantDropdownItemProps) {
  const isNormal = fontWeight === 'normal'

  const content = (
    <>
      <div className="flex items-center gap-2 truncate">
        {icon && <span className="shrink-0 size-4 flex items-center justify-center text-neutral-500">{icon}</span>}
        <span className={cn('truncate', isNormal ? 'font-normal' : active ? 'font-semibold' : 'font-medium')}>
          {children}
        </span>
      </div>
      {active && (
        <span
          aria-hidden="true"
          className="flex size-3.5 shrink-0 items-center justify-center rounded-full bg-black text-white"
        >
          <HugeiconsIcon icon={Tick01Icon} className="size-2.5" strokeWidth={3.5} />
        </span>
      )}
    </>
  )

  const commonClass = cn(
    'relative z-[1] flex w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[13px] transition-colors duration-150 select-none outline-none focus-visible:ring-1 focus-visible:ring-black/20',
    isNormal ? 'font-normal' : 'font-medium',
    variant === 'default'
      ? active
        ? cn('text-black hover:bg-neutral-100/80 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent', isNormal ? 'font-normal' : 'font-semibold')
        : 'text-neutral-600 hover:bg-neutral-100 hover:text-black focus-visible:text-black [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent'
      : 'text-red-600 hover:bg-red-50 hover:text-red-700 focus-visible:text-red-700 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent',
    className
  )

  if (href) {
    return (
      <Link
        href={href}
        onClick={onClick}
        className={commonClass}
        role="menuitem"
        data-vibrant-dropdown-item
        data-variant={variant}
        data-active={active ? 'true' : undefined}
      >
        {content}
      </Link>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={commonClass}
      role="menuitem"
      data-vibrant-dropdown-item
      data-variant={variant}
      data-active={active ? 'true' : undefined}
    >
      {content}
    </button>
  )
}

/**
 * Hairline separator
 */
export function VibrantDropdownSeparator({ className }: { className?: string }) {
  return <div className={cn('my-1 h-px bg-black/[0.06]', className)} />
}

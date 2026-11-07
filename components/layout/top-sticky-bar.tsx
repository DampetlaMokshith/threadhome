'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUpRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TopStickyBarProps {
  /** Announcement text to display */
  text?: React.ReactNode
  /** Destination link */
  href?: string
  /** Visual theme variant */
  variant?: 'light' | 'dark' | 'contrast'
  /** Optional extra classes */
  className?: string
  /** Whether to show the bullet dot */
  showDot?: boolean
  /** Whether to show the external arrow icon */
  showArrow?: boolean
  /** Whether the banner can be dismissed */
  dismissible?: boolean
  /** Controlled open state */
  isOpen?: boolean
  /** Callback when dismissed */
  onDismiss?: () => void
  /** Storage key for session persistence */
  storageKey?: string
}

export function TopStickyBar({
  text = 'Early price: everything for $99, lifetime',
  href = '/products',
  variant = 'light',
  className,
  showDot = true,
  showArrow = true,
  dismissible = true,
  isOpen: controlledOpen,
  onDismiss,
  storageKey = 'threadhome_banner_dismissed',
}: TopStickyBarProps) {
  const [internalOpen, setInternalOpen] = useState(true)

  // Sync with session storage on mount
  useEffect(() => {
    try {
      if (storageKey && sessionStorage.getItem(storageKey) === 'true') {
        setInternalOpen(false)
        onDismiss?.()
      }
    } catch {
      // Storage unavailable or disabled
    }
  }, [storageKey, onDismiss])

  const isControlled = typeof controlledOpen === 'boolean'
  const isVisible = isControlled ? controlledOpen : internalOpen

  const handleClose = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setInternalOpen(false)
    try {
      if (storageKey) {
        sessionStorage.setItem(storageKey, 'true')
      }
    } catch {
      // Storage unavailable or disabled
    }
    onDismiss?.()
  }

  // Visual theme variants:
  // - 'light': Exact replica of user's uploaded reference screenshot (#e6e8ee cool gray bg, #111218 dark text)
  // - 'dark': High-contrast dark banner (#16171d bg, white text)
  // - 'contrast': System theme-adaptive (bg-primary / text-primary-foreground)
  const variantStyles = {
    light: {
      bar: 'bg-[#e6e8ee] text-[#111218]/85 hover:text-[#111218]',
      dot: 'bg-[#111218]/70',
      text: 'text-[#111218]',
      arrow: 'text-[#111218]',
      closeButton:
        'text-[#111218]/60 hover:text-[#111218] hover:bg-black/[0.07] active:bg-black/[0.12]',
    },
    dark: {
      bar: 'bg-[#16171d] text-white/85 hover:text-white',
      dot: 'bg-white/70',
      text: 'text-white',
      arrow: 'text-white',
      closeButton:
        'text-white/60 hover:text-white hover:bg-white/[0.1] active:bg-white/[0.18]',
    },
    contrast: {
      bar: 'bg-primary text-primary-foreground/85 hover:text-primary-foreground',
      dot: 'bg-primary-foreground/70',
      text: 'text-primary-foreground',
      arrow: 'text-primary-foreground',
      closeButton:
        'text-primary-foreground/60 hover:text-primary-foreground hover:bg-primary-foreground/[0.1] active:bg-primary-foreground/[0.18]',
    },
  }[variant]

  return (
    <AnimatePresence initial={false}>
      {isVisible && (
        <motion.aside
          key="top-sticky-bar"
          aria-label="Announcement banner"
          className="w-full shrink-0 relative z-30 overflow-hidden"
          initial={{ height: 'auto', opacity: 1 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{
            height: 0,
            opacity: 0,
            transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
          }}
        >
          <div className="relative w-full">
            <Link
              data-launch-banner="true"
              href={href}
              className={cn(
                'planes-banner-scallop group/banner flex h-[var(--banner-h,2.25rem)] w-full items-center justify-center gap-1.5 sm:gap-2 overflow-hidden px-8 sm:px-12 pb-1.5 text-[11px] sm:text-[12px] tracking-[-0.01em] transition-colors cursor-pointer select-none',
                variantStyles.bar,
                className
              )}
            >
              {showDot && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1 sm:size-1.5 shrink-0 rounded-full',
                    variantStyles.dot
                  )}
                />
              )}
              <span
                className={cn(
                  'font-medium truncate max-w-[calc(100%-48px)] sm:max-w-none',
                  variantStyles.text
                )}
              >
                {text}
              </span>
              {showArrow && (
                <ArrowUpRight
                  className={cn(
                    'size-3 sm:size-3.5 shrink-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/banner:rotate-45',
                    variantStyles.arrow
                  )}
                  aria-hidden="true"
                />
              )}
            </Link>

            {dismissible && (
              <button
                type="button"
                onClick={handleClose}
                aria-label="Dismiss banner"
                title="Dismiss banner"
                className={cn(
                  'absolute right-1.5 sm:right-3 top-[calc(50%-3px)] -translate-y-1/2 z-40',
                  'size-6 sm:size-6.5 rounded-full flex items-center justify-center',
                  'transition-all duration-200 cursor-pointer active:scale-95',
                  'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black/30',
                  variantStyles.closeButton
                )}
              >
                <X className="size-3 sm:size-3.5" aria-hidden="true" />
                <span className="sr-only">Close announcement</span>
              </button>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

export default TopStickyBar

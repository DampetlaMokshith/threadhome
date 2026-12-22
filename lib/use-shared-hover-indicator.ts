'use client'

import { useEffect, type RefObject } from 'react'
import gsap from 'gsap'

export interface UseSharedHoverIndicatorOptions {
  /** Relative container element holding both the floating indicator and hoverable items */
  containerRef: RefObject<HTMLElement | null>
  /** Floating background pill element (`position: absolute; top: 0; left: 0; pointer-events: none; z-index: 0`) */
  indicatorRef: RefObject<HTMLElement | null>
  /** CSS selector matching interactive items inside containerRef */
  itemSelector: string
  /** Whether the container is currently interactive/visible (e.g. dropdown open state or auth ready) */
  enabled?: boolean
  /** Optional viewport media query gating (e.g. '(min-width: 1024px)') */
  minMediaQuery?: string
  /** Optional hook called whenever a target becomes active under pointer/focus */
  onTargetChange?: (target: HTMLElement, indicator: HTMLElement) => void
  /** Extra dependencies that rebind listeners when items mount or change */
  deps?: unknown[]
}

/**
 * ReactDrops-inspired shared floating hover/focus indicator driven by GSAP.
 * - Enters at the target item with `scale: 0.96 -> 1` and `opacity: 0 -> 1` (`0.18s back.out(1)` + `power3.out`).
 * - Glides smoothly across items with `0.32s back.out(1)` preserving spatial continuity.
 * - Fades out gently on pointer leave / focus exit (`1s power4.out`).
 * - Automatically gates to fine-pointer hover devices and respects `prefers-reduced-motion`.
 */
export function useSharedHoverIndicator({
  containerRef,
  indicatorRef,
  itemSelector,
  enabled = true,
  minMediaQuery,
  onTargetChange,
  deps = [],
}: UseSharedHoverIndicatorOptions) {
  useEffect(() => {
    const container = containerRef.current
    const indicator = indicatorRef.current
    if (!container || !indicator) return

    if (!enabled) {
      gsap.killTweensOf(indicator)
      gsap.set(indicator, { opacity: 0 })
      return
    }

    const items = Array.from(container.querySelectorAll<HTMLElement>(itemSelector))
    if (items.length === 0) return

    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finePointerMq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const minWidthMq = minMediaQuery ? window.matchMedia(minMediaQuery) : null

    let currentTarget: HTMLElement =
      container.querySelector<HTMLElement>(`${itemSelector}[data-active="true"]`) ?? items[0]
    let isVisible = false

    const canAnimateHover = () =>
      finePointerMq.matches && (minWidthMq ? minWidthMq.matches : true)

    const moveIndicator = (target: HTMLElement, immediate = false) => {
      if (!canAnimateHover()) return

      const targetRect = target.getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()
      if (targetRect.width === 0 || targetRect.height === 0) return

      onTargetChange?.(target, indicator)

      gsap.killTweensOf(indicator)
      const vars = {
        x: targetRect.left - containerRect.left - container.clientLeft + container.scrollLeft,
        y: targetRect.top - containerRect.top - container.clientTop + container.scrollTop,
        width: targetRect.width,
        height: targetRect.height,
        scale: 1,
      }

      if (immediate) {
        gsap.set(indicator, { ...vars, opacity: isVisible ? 1 : 0 })
      } else if (reducedMotionMq.matches) {
        gsap.set(indicator, { ...vars, opacity: 1 })
      } else {
        if (!isVisible) {
          gsap.set(indicator, { ...vars, scale: 0.96, opacity: 0 })
        }
        gsap.to(indicator, {
          ...vars,
          duration: isVisible ? 0.32 : 0.18,
          ease: 'back.out(1)',
        })
        gsap.to(indicator, {
          opacity: 1,
          duration: 0.18,
          ease: 'power3.out',
        })
      }

      if (!immediate) {
        isVisible = true
      }
    }

    const hideIndicator = () => {
      if (!isVisible) return
      gsap.killTweensOf(indicator)
      if (reducedMotionMq.matches || !canAnimateHover()) {
        gsap.set(indicator, { opacity: 0 })
      } else {
        gsap.to(indicator, {
          opacity: 0,
          duration: 1,
          ease: 'power4.out',
        })
      }
      isVisible = false
    }

    const syncViewportState = () => {
      if (!canAnimateHover()) {
        gsap.set(indicator, { opacity: 0 })
        isVisible = false
      } else {
        moveIndicator(currentTarget, true)
      }
    }

    syncViewportState()

    const handleMotionChange = () => {
      if (reducedMotionMq.matches && isVisible) {
        moveIndicator(currentTarget, true)
      }
    }

    finePointerMq.addEventListener('change', syncViewportState)
    minWidthMq?.addEventListener('change', syncViewportState)
    reducedMotionMq.addEventListener('change', handleMotionChange)

    const cleanups = items.map((item) => {
      const handleEnter = () => {
        currentTarget = item
        moveIndicator(item)
      }
      const handleLeave = (e: PointerEvent) => {
        const next = e.relatedTarget
        if (next instanceof Element && container.contains(next) && next.closest(itemSelector)) {
          return
        }
        if (!container.querySelector(':focus-visible')) {
          hideIndicator()
        }
      }
      const handleFocus = () => {
        if (!item.matches(':focus-visible')) return
        currentTarget = item
        moveIndicator(item)
      }

      item.addEventListener('pointerenter', handleEnter)
      item.addEventListener('pointerleave', handleLeave)
      item.addEventListener('focus', handleFocus)

      return () => {
        item.removeEventListener('pointerenter', handleEnter)
        item.removeEventListener('pointerleave', handleLeave)
        item.removeEventListener('focus', handleFocus)
      }
    })

    const handleContainerLeave = () => {
      if (!container.querySelector(':focus-visible')) {
        hideIndicator()
      }
    }
    const handleContainerFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget
      if (!(next instanceof Node && container.contains(next)) && !container.matches(':hover')) {
        hideIndicator()
      }
    }

    container.addEventListener('pointerleave', handleContainerLeave)
    container.addEventListener('focusout', handleContainerFocusOut)

    const resizeObserver = new ResizeObserver(() => {
      if (isVisible) moveIndicator(currentTarget, true)
    })
    resizeObserver.observe(container)

    return () => {
      cleanups.forEach((fn) => fn())
      finePointerMq.removeEventListener('change', syncViewportState)
      minWidthMq?.removeEventListener('change', syncViewportState)
      reducedMotionMq.removeEventListener('change', handleMotionChange)
      container.removeEventListener('pointerleave', handleContainerLeave)
      container.removeEventListener('focusout', handleContainerFocusOut)
      resizeObserver.disconnect()
      gsap.killTweensOf(indicator)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, itemSelector, minMediaQuery, ...deps])
}

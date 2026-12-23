'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import Lenis from 'lenis'

let activeLenisInstance: Lenis | null = null

export function getLenisInstance(): Lenis | null {
  return activeLenisInstance
}

function getNavbarOffset(): number {
  if (typeof window === 'undefined') return 72
  const navHeight =
    Number.parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--nav-total-height'),
      10
    ) || 56
  return navHeight + 16
}

function isInsideInteractiveOverlay(node: Element): boolean {
  return Boolean(
    node.closest(
      '[data-lenis-prevent], [data-lenis-prevent-wheel], [role="dialog"], [role="alertdialog"], [data-slot="dialog-content"], [data-slot="drawer-content"], [data-slot="alert-dialog-content"], [data-vaul-drawer]'
    )
  )
}

export function SmoothScrollProvider() {
  const pathname = usePathname()
  const lenisRef = useRef<Lenis | null>(null)
  const isStudioRoute = Boolean(pathname?.startsWith('/studio'))

  // Prevent browser image-drag ghosts globally (Chrome/Safari/Firefox, including images inside links)
  useEffect(() => {
    if (isStudioRoute) return

    let startedOnImage = false

    const isImageHit = (target: EventTarget | null, clientX?: number, clientY?: number) => {
      if (target instanceof HTMLImageElement || target instanceof SVGImageElement) {
        return true
      }
      if (target instanceof Element && target.closest('picture')) {
        return true
      }
      if (
        typeof clientX === 'number' &&
        typeof clientY === 'number' &&
        typeof document.elementsFromPoint === 'function'
      ) {
        const hitStack = document.elementsFromPoint(clientX, clientY)
        for (const el of hitStack) {
          if (el instanceof HTMLImageElement || el instanceof SVGImageElement) {
            return true
          }
          // Stop checking behind non-overlay wrapper boundaries only if unrelated
          if (el.tagName === 'BODY' || el.tagName === 'HTML') break
        }
      }
      return false
    }

    const handlePointerDown = (e: PointerEvent) => {
      startedOnImage = isImageHit(e.target, e.clientX, e.clientY)
    }

    const handlePointerEnd = () => {
      startedOnImage = false
    }

    const handleDragStart = (e: DragEvent) => {
      if (startedOnImage || isImageHit(e.target, e.clientX, e.clientY)) {
        e.preventDefault()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('pointerup', handlePointerEnd, true)
    document.addEventListener('pointercancel', handlePointerEnd, true)
    document.addEventListener('dragstart', handleDragStart, true)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('pointerup', handlePointerEnd, true)
      document.removeEventListener('pointercancel', handlePointerEnd, true)
      document.removeEventListener('dragstart', handleDragStart, true)
    }
  }, [isStudioRoute])

  useEffect(() => {
    if (isStudioRoute) {
      lenisRef.current?.destroy()
      lenisRef.current = null
      activeLenisInstance = null
      return
    }

    const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (reducedMotionMq.matches) {
      return
    }

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.095,
      smoothWheel: true,
      allowNestedScroll: true,
      overscroll: true,
      prevent: (node) => isInsideInteractiveOverlay(node),
    })

    lenisRef.current = lenis
    activeLenisInstance = lenis

    // Pause Lenis cleanly while modals/drawers lock body scroll, resume on close
    const syncScrollLock = () => {
      const locked =
        document.body.hasAttribute('data-scroll-locked') ||
        document.body.style.overflow === 'hidden'
      if (locked) {
        lenis.stop()
      } else {
        lenis.start()
      }
    }

    syncScrollLock()

    const bodyObserver = new MutationObserver(syncScrollLock)
    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-scroll-locked', 'style'],
    })

    // Match kobbe.io smooth hash navigation with navbar offset
    const handleAnchorClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return
      }
      const targetEl = e.target instanceof Element ? e.target.closest('a[href]') : null
      if (!(targetEl instanceof HTMLAnchorElement) || targetEl.target) return

      let parsedUrl: URL
      try {
        parsedUrl = new URL(targetEl.href)
      } catch {
        return
      }

      if (
        parsedUrl.origin !== window.location.origin ||
        parsedUrl.pathname !== window.location.pathname ||
        !parsedUrl.hash
      ) {
        return
      }

      const id = decodeURIComponent(parsedUrl.hash.slice(1))
      if (!id) return
      const hashTarget = document.getElementById(id)
      if (!hashTarget) return

      e.preventDefault()
      lenis.scrollTo(hashTarget, { offset: -getNavbarOffset() })
      window.history.pushState(window.history.state, '', parsedUrl.hash)
    }

    document.addEventListener('click', handleAnchorClick, true)

    const handleReducedMotionChange = () => {
      if (reducedMotionMq.matches) {
        lenis.destroy()
        lenisRef.current = null
        activeLenisInstance = null
      }
    }
    reducedMotionMq.addEventListener('change', handleReducedMotionChange)

    return () => {
      document.removeEventListener('click', handleAnchorClick, true)
      reducedMotionMq.removeEventListener('change', handleReducedMotionChange)
      bodyObserver.disconnect()
      lenis.destroy()
      if (lenisRef.current === lenis) {
        lenisRef.current = null
      }
      if (activeLenisInstance === lenis) {
        activeLenisInstance = null
      }
    }
  }, [pathname?.startsWith('/studio')])

  // Keep Lenis bounds and hash scroll aligned across App Router page transitions
  useEffect(() => {
    const lenis = lenisRef.current
    if (!lenis || pathname?.startsWith('/studio')) return

    lenis.start()
    const rafId = requestAnimationFrame(() => {
      lenis.resize()
      if (window.location.hash) {
        const id = decodeURIComponent(window.location.hash.slice(1))
        const hashTarget = id ? document.getElementById(id) : null
        if (hashTarget) {
          lenis.scrollTo(hashTarget, { offset: -getNavbarOffset() })
        }
      }
    })

    return () => cancelAnimationFrame(rafId)
  }, [pathname])

  return null
}

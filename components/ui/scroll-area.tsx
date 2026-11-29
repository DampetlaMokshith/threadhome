"use client"

import * as React from "react"
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area"

import { cn } from "@/lib/utils"

export interface ScrollEdgeState {
  canScrollUp: boolean
  canScrollDown: boolean
}

interface ScrollAreaProps
  extends React.ComponentProps<typeof ScrollAreaPrimitive.Root> {
  showVerticalButtons?: boolean
  onScrollEdgeChange?: (state: ScrollEdgeState) => void
}

function ScrollArea({
  className,
  children,
  showVerticalButtons = false,
  onScrollEdgeChange,
  ...props
}: ScrollAreaProps) {
  const viewportRef = React.useRef<HTMLDivElement>(null)
  const onScrollEdgeChangeRef = React.useRef(onScrollEdgeChange)
  const edgesRef = React.useRef<ScrollEdgeState>({
    canScrollUp: false,
    canScrollDown: false,
  })

  React.useEffect(() => {
    onScrollEdgeChangeRef.current = onScrollEdgeChange
  }, [onScrollEdgeChange])

  const [edges, setEdges] = React.useState<ScrollEdgeState>({
    canScrollUp: false,
    canScrollDown: false,
  })

  const updateScrollEdges = React.useCallback(() => {
    const el = viewportRef.current
    if (!el) return

    const canScrollUp = el.scrollTop > 4
    const canScrollDown = el.scrollTop + el.clientHeight < el.scrollHeight - 4

    if (
      edgesRef.current.canScrollUp === canScrollUp &&
      edgesRef.current.canScrollDown === canScrollDown
    ) {
      return
    }

    const next: ScrollEdgeState = { canScrollUp, canScrollDown }
    edgesRef.current = next
    setEdges(next)
    onScrollEdgeChangeRef.current?.(next)
  }, [])

  React.useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    updateScrollEdges()

    const observer = new ResizeObserver(() => updateScrollEdges())
    observer.observe(el)
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild)
    }

    window.addEventListener("resize", updateScrollEdges)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", updateScrollEdges)
    }
  }, [updateScrollEdges])

  const scrollByStep = (delta: number) => {
    viewportRef.current?.scrollBy({ top: delta, behavior: "smooth" })
  }

  const hasOverflow = edges.canScrollUp || edges.canScrollDown

  React.useEffect(() => {
    const viewport = viewportRef.current
    const root = viewport?.parentElement
    if (!viewport || !root || !hasOverflow) return

    const handleRootWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return

      const target = event.target as Node | null
      if (!target || viewport.contains(target)) return
      if (
        target instanceof Element &&
        target.closest('[data-slot="scroll-area-thumb"]')
      ) {
        return
      }

      const maxScrollTop = viewport.scrollHeight - viewport.clientHeight
      if (maxScrollTop <= 0) return

      const canScrollInDirection =
        (event.deltaY < 0 && viewport.scrollTop > 0) ||
        (event.deltaY > 0 && viewport.scrollTop < maxScrollTop)

      if (!canScrollInDirection) return

      event.preventDefault()
      viewport.scrollTop = Math.min(
        maxScrollTop,
        Math.max(0, viewport.scrollTop + event.deltaY)
      )
    }

    root.addEventListener("wheel", handleRootWheel, { passive: false })
    return () => root.removeEventListener("wheel", handleRootWheel)
  }, [hasOverflow])

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        onScroll={updateScrollEdges}
        data-slot="scroll-area-viewport"
        className="focus-visible:ring-ring/50 size-full max-h-[inherit] rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:outline-1"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>

      {showVerticalButtons && hasOverflow && (
        <button
          type="button"
          onClick={() => scrollByStep(-150)}
          disabled={!edges.canScrollUp}
          aria-label="Scroll up"
          className="hidden lg:flex absolute top-0 right-0 z-20 w-2 h-3.5 items-center justify-center text-[#808080] hover:text-[#555555] disabled:text-neutral-300 transition-colors cursor-pointer disabled:cursor-default active:scale-90"
        >
          <svg width="6" height="5" viewBox="0 0 8 6" fill="currentColor" aria-hidden="true">
            <path d="M4 0.5L7.5 5.5H0.5L4 0.5Z" />
          </svg>
        </button>
      )}

      <ScrollBar
        style={
          showVerticalButtons && hasOverflow
            ? { top: 16, bottom: 16, height: "auto" }
            : undefined
        }
      />

      {showVerticalButtons && hasOverflow && (
        <button
          type="button"
          onClick={() => scrollByStep(150)}
          disabled={!edges.canScrollDown}
          aria-label="Scroll down"
          className="hidden lg:flex absolute bottom-0 right-0 z-20 w-2 h-3.5 items-center justify-center text-[#808080] hover:text-[#555555] disabled:text-neutral-300 transition-colors cursor-pointer disabled:cursor-default active:scale-90"
        >
          <svg width="6" height="5" viewBox="0 0 8 6" fill="currentColor" aria-hidden="true">
            <path d="M4 5.5L0.5 0.5H7.5L4 5.5Z" />
          </svg>
        </button>
      )}

      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  )
}

function ScrollBar({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>) {
  return (
    <ScrollAreaPrimitive.ScrollAreaScrollbar
      data-slot="scroll-area-scrollbar"
      orientation={orientation}
      className={cn(
        "flex touch-none transition-colors select-none",
        orientation === "vertical" &&
          "h-full w-2 px-[1.5px] py-0 border-l border-l-transparent",
        orientation === "horizontal" &&
          "h-2 py-[1.5px] px-0 flex-col border-t border-t-transparent",
        className
      )}
      {...props}
    >
      <ScrollAreaPrimitive.ScrollAreaThumb
        data-slot="scroll-area-thumb"
        className="bg-[#808080] hover:bg-[#555555] dark:bg-white/40 dark:hover:bg-white/60 relative flex-1 rounded-full transition-colors"
      />
    </ScrollAreaPrimitive.ScrollAreaScrollbar>
  )
}

export { ScrollArea, ScrollBar }

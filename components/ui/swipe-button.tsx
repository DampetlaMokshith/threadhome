"use client"

import { CSSProperties, useEffect, useRef, useState, useCallback } from "react"
import { HugeiconsIcon } from "@/components/ui/hugeicon"
import { Tick01Icon, ChevronRightIcon } from "@hugeicons/core-free-icons"
import { cn } from "@/lib/utils"
import { sound } from "@/lib/sound"

export interface SwipeButtonProps extends React.HTMLAttributes<HTMLDivElement> {
  onSwipeComplete?: () => boolean | void | Promise<boolean | void>
  text?: string
  className?: string
  gap?: number
  validationDuration?: number
  disabled?: boolean
}

// Precision SwipeButton with zero closure lag and 60% completion threshold
export function SwipeButton({
  onSwipeComplete,
  text = "Swipe to validate",
  className,
  gap = 3,
  validationDuration = 2000,
  disabled = false,
  ...props
}: SwipeButtonProps) {
  const [isValidated, setIsValidated] = useState(false)
  const [currentX, setCurrentX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const isDraggingRef = useRef(false)
  const startXRef = useRef(0)
  const currentXRef = useRef(0)
  const maxSwipeRef = useRef(0)
  const isValidatedRef = useRef(false)
  const lastSwipeStepRef = useRef(0)
  const onSwipeCompleteRef = useRef(onSwipeComplete)
  onSwipeCompleteRef.current = onSwipeComplete

  useEffect(() => {
    isValidatedRef.current = isValidated
  }, [isValidated])

  useEffect(() => {
    if (isValidated) {
      const timer = setTimeout(() => {
        setIsValidated(false)
        setCurrentX(0)
        currentXRef.current = 0
        isDraggingRef.current = false
        setIsDragging(false)
      }, validationDuration)
      return () => clearTimeout(timer)
    }
  }, [isValidated, validationDuration])

  const calculateMaxSwipe = useCallback(() => {
    const containerWidth = containerRef.current?.offsetWidth || 0
    const buttonWidth = buttonRef.current?.offsetWidth || 38
    const max = Math.max(0, containerWidth - buttonWidth - gap * 2)
    maxSwipeRef.current = max
    return max
  }, [gap])

  const completeSwipe = useCallback(async () => {
    if (isValidatedRef.current) return
    isValidatedRef.current = true
    isDraggingRef.current = false
    setIsDragging(false)

    const maxSwipe = maxSwipeRef.current || calculateMaxSwipe()
    setCurrentX(maxSwipe)
    currentXRef.current = maxSwipe

    const result = await onSwipeCompleteRef.current?.()
    if (result === false) {
      sound.error()
      isValidatedRef.current = false
      setIsValidated(false)
      setCurrentX(0)
      currentXRef.current = 0
      return
    }

    sound.success()
    setIsValidated(true)
  }, [calculateMaxSwipe])

  const handleStart = (clientX: number) => {
    if (isValidatedRef.current || disabled) return
    calculateMaxSwipe()
    startXRef.current = clientX
    currentXRef.current = 0
    lastSwipeStepRef.current = 0
    isDraggingRef.current = true
    setIsDragging(true)
    sound.swipeStart()
  }

  const handleMove = useCallback((clientX: number) => {
    if (!isDraggingRef.current || isValidatedRef.current || disabled) return

    const maxSwipe = maxSwipeRef.current || calculateMaxSwipe()
    let newX = clientX - startXRef.current
    newX = Math.max(0, Math.min(newX, maxSwipe))

    currentXRef.current = newX
    setCurrentX(newX)

    if (maxSwipe > 0) {
      const progress = newX / maxSwipe
      const step = Math.floor(progress * 6)
      if (step !== lastSwipeStepRef.current && step > 0 && step < 6) {
        lastSwipeStepRef.current = step
        sound.swipeStep(progress)
      }
    }

    // Immediate complete if dragged all the way to the end
    if (maxSwipe > 0 && newX >= maxSwipe - 4) {
      completeSwipe()
    }
  }, [disabled, calculateMaxSwipe, completeSwipe])

  const handleEnd = useCallback(() => {
    if (!isDraggingRef.current || isValidatedRef.current || disabled) return

    const maxSwipe = maxSwipeRef.current || calculateMaxSwipe()
    // Senior UI/UX threshold: swiping past 60% or within 30px of end confirms intent
    const reachedThreshold = maxSwipe > 0 && (
      currentXRef.current >= maxSwipe * 0.6 ||
      currentXRef.current >= maxSwipe - 30
    )

    if (reachedThreshold) {
      completeSwipe()
    } else {
      isDraggingRef.current = false
      setIsDragging(false)
      setCurrentX(0)
      currentXRef.current = 0
      lastSwipeStepRef.current = 0
    }
  }, [disabled, calculateMaxSwipe, completeSwipe])

  // Global window listeners guarantee no lost drops or missed releases
  useEffect(() => {
    if (!isDragging) return

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
      handleMove(clientX)
    }

    const onPointerUp = () => {
      handleEnd()
    }

    window.addEventListener("mousemove", onPointerMove)
    window.addEventListener("mouseup", onPointerUp)
    window.addEventListener("touchmove", onPointerMove, { passive: true })
    window.addEventListener("touchend", onPointerUp)

    return () => {
      window.removeEventListener("mousemove", onPointerMove)
      window.removeEventListener("mouseup", onPointerUp)
      window.removeEventListener("touchmove", onPointerMove)
      window.removeEventListener("touchend", onPointerUp)
    }
  }, [isDragging, handleMove, handleEnd])

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative h-11 w-[250px] overflow-hidden rounded-[10px]",
        "border border-neutral-200 bg-white shadow-xs dark:border-neutral-800 dark:bg-neutral-900",
        "transition-colors duration-200 select-none touch-none",
        isValidated ? "cursor-default" : "cursor-grab active:cursor-grabbing",
        disabled && "opacity-50 cursor-not-allowed pointer-events-none",
        className
      )}
      onTouchStart={(e) => handleStart(e.touches[0].clientX)}
      onMouseDown={(e) => handleStart(e.clientX)}
      role="button"
      aria-label={text}
      {...props}
    >
      <button
        type="button"
        ref={buttonRef}
        className={cn(
          "absolute rounded-[7px]",
          "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900",
          "flex items-center justify-center",
          "cursor-grab active:cursor-grabbing",
          "shadow-sm transition-all duration-300",
          "hover:bg-neutral-800 dark:hover:bg-neutral-100",
          "focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:outline-none dark:focus-visible:ring-neutral-600 dark:focus-visible:ring-offset-neutral-900",
          "disabled:pointer-events-none",
          isValidated &&
            "w-[calc(100%-6px)] cursor-default bg-neutral-900 opacity-100 dark:bg-white"
        )}
        style={{
          width: isValidated ? `calc(100% - ${gap * 2}px)` : "38px",
          height: `calc(100% - ${gap * 2}px)`,
          left: `${gap}px`,
          top: `${gap}px`,
          transform: isValidated ? "none" : `translateX(${currentX}px)`,
          transition: isDragging ? "none" : "all 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
        aria-label={isValidated ? "Validated" : text}
        disabled={isValidated || disabled}
      >
        {isValidated ? (
          <HugeiconsIcon icon={Tick01Icon} size={16} strokeWidth={2.5} aria-hidden />
        ) : (
          <HugeiconsIcon icon={ChevronRightIcon} size={16} strokeWidth={2.5} aria-hidden className="translate-x-[0.5px]" />
        )}
      </button>

      <div className="flex h-full w-full items-center justify-center">
        <span
          style={{ "--swipe-button-text-width": "140px" } as CSSProperties}
          className={cn(
            "pointer-events-none mx-auto max-w-md text-sm font-medium text-neutral-600/70 dark:text-neutral-400/70",
            "animate-swipe-button-text [background-size:var(--swipe-button-text-width)_100%] bg-clip-text [background-position:0_0] bg-no-repeat select-none",
            "bg-gradient-to-r from-transparent via-black/80 via-50% to-transparent dark:via-white/80"
          )}
        >
          {isValidated ? "Added to Cart" : text}
        </span>
      </div>
    </div>
  )
}

export default SwipeButton

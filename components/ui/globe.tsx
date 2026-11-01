"use client"

import { useEffect, useRef, useState } from "react"
import createGlobe, { COBEOptions } from "cobe"
import { useMotionValue, useSpring } from "motion/react"

import { cn } from "@/lib/utils"

const MOVEMENT_DAMPING = 1400

const GLOBE_CONFIG: COBEOptions = {
  width: 800,
  height: 800,
  onRender: () => {},
  devicePixelRatio: 2,
  phi: 0,
  theta: 0.3,
  dark: 0,
  diffuse: 0.4,
  mapSamples: 16000,
  mapBrightness: 1.2,
  baseColor: [1, 1, 1],
  markerColor: [251 / 255, 100 / 255, 21 / 255],
  glowColor: [1, 1, 1],
  markers: [
    { location: [14.5995, 120.9842], size: 0.03 },
    { location: [19.076, 72.8777], size: 0.1 },
    { location: [23.8103, 90.4125], size: 0.05 },
    { location: [30.0444, 31.2357], size: 0.07 },
    { location: [39.9042, 116.4074], size: 0.08 },
    { location: [-23.5505, -46.6333], size: 0.1 },
    { location: [19.4326, -99.1332], size: 0.1 },
    { location: [40.7128, -74.006], size: 0.1 },
    { location: [34.6937, 135.5022], size: 0.05 },
    { location: [41.0082, 28.9784], size: 0.06 },
  ],
}

export function Globe({
  className,
  config = GLOBE_CONFIG,
}: {
  className?: string
  config?: COBEOptions
}) {
  const phiRef = useRef(0)
  const widthRef = useRef(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerInteracting = useRef<number | null>(null)
  const pointerInteractionMovement = useRef(0)
  const [isWebGLSupported, setIsWebGLSupported] = useState(true)
  const [hasRendered, setHasRendered] = useState(false)
  const hasRenderedRef = useRef(false)

  const r = useMotionValue(0)
  const rs = useSpring(r, {
    mass: 1,
    damping: 30,
    stiffness: 100,
  })

  const updatePointerInteraction = (value: number | null) => {
    pointerInteracting.current = value
    if (canvasRef.current) {
      canvasRef.current.style.cursor = value !== null ? "grabbing" : "grab"
    }
  }

  const updateMovement = (clientX: number) => {
    if (pointerInteracting.current !== null) {
      const delta = clientX - pointerInteracting.current
      pointerInteractionMovement.current = delta
      r.set(r.get() + delta / MOVEMENT_DAMPING)
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    setHasRendered(false)
    hasRenderedRef.current = false

    const supportsWebGL = () => {
      try {
        const testCanvas = document.createElement("canvas")
        return !!(
          testCanvas.getContext("webgl2") ||
          testCanvas.getContext("webgl") ||
          testCanvas.getContext("experimental-webgl")
        )
      } catch {
        return false
      }
    }

    if (!supportsWebGL()) {
      setIsWebGLSupported(false)
      if (process.env.NODE_ENV === "development") {
        console.warn("Globe: WebGL is not supported in this environment.")
      }
      return
    }

    setIsWebGLSupported(true)

    const onResize = () => {
      if (canvas) {
        widthRef.current = canvas.offsetWidth || 600
      }
    }

    window.addEventListener("resize", onResize)
    onResize()

    let globe: ReturnType<typeof createGlobe> | null = null

    try {
      const initialWidth = (widthRef.current || canvas.offsetWidth || 600) * 2
      globe = createGlobe(canvas, {
        ...config,
        width: initialWidth,
        height: initialWidth,
        onRender: (state) => {
          if (!pointerInteracting.current) phiRef.current += 0.005
          state.phi = phiRef.current + rs.get()
          const currentWidth = (widthRef.current || canvas.offsetWidth || 600) * 2
          state.width = currentWidth
          state.height = currentWidth
          if (!hasRenderedRef.current) {
            hasRenderedRef.current = true
            setHasRendered(true)
          }
        },
      })
    } catch (error) {
      setIsWebGLSupported(false)
      if (process.env.NODE_ENV === "development") {
        console.error("Globe: failed to initialize.", error)
      }
      window.removeEventListener("resize", onResize)
      return
    }

    return () => {
      globe?.destroy()
      window.removeEventListener("resize", onResize)
    }
  }, [rs, config])

  const showFallback = !isWebGLSupported || !hasRendered

  return (
    <div
      className={cn(
        "absolute inset-0 mx-auto aspect-[1/1] w-full max-w-[600px]",
        className
      )}
    >
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-500",
          showFallback ? "opacity-100" : "opacity-0"
        )}
      >
        <div className="relative size-full">
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#e5e7eb_45%,#9ca3af_72%,#6b7280_100%)] shadow-[inset_0_0_40px_rgba(0,0,0,0.25),0_0_40px_rgba(0,0,0,0.12)]" />
          <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_90deg,rgba(255,255,255,0.5),rgba(255,255,255,0)_25%,rgba(255,255,255,0.25)_50%,rgba(255,255,255,0)_75%,rgba(255,255,255,0.5))] opacity-40 animate-[spin_20s_linear_infinite]" />
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_65%_35%,rgba(255,255,255,0.55),rgba(255,255,255,0)_55%)]" />
        </div>
      </div>
      {isWebGLSupported && (
        <canvas
          className={cn(
            "size-full transition-opacity duration-500 [contain:layout_paint_size]",
            hasRendered ? "opacity-100" : "opacity-0"
          )}
          ref={canvasRef}
          onPointerDown={(e) => {
            pointerInteracting.current = e.clientX
            updatePointerInteraction(e.clientX)
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {}
          }}
          onPointerUp={(e) => {
            updatePointerInteraction(null)
            try {
              e.currentTarget.releasePointerCapture(e.pointerId)
            } catch {}
          }}
          onPointerCancel={(e) => {
            updatePointerInteraction(null)
            try {
              e.currentTarget.releasePointerCapture(e.pointerId)
            } catch {}
          }}
          onPointerMove={(e) => updateMovement(e.clientX)}
        />
      )}
    </div>
  )
}

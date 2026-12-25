"use client"

import { ElementType, forwardRef, useImperativeHandle, useRef, useState } from "react"
import { motion, useInView, UseInViewOptions, Variants } from "framer-motion"
import Image from "next/image"

import { cn } from "@/lib/utils"

interface MediaBetweenTextProps {
  /**
   * The text to display before the media
   */
  firstText: string

  /**
   * The text to display after the media
   */
  secondText: string

  /**
   * URL of the media (image or video) to display
   */
  mediaUrl: string

  /**
   * Type of media to display
   */
  mediaType: "image" | "video"

  /**
   * Optional class name for the media container
   */
  mediaContainerClassName?: string

  /**
   * Optional class name for the inner media element
   */
  mediaClassName?: string

  /**
   * Fallback URL for video poster or image loading
   */
  fallbackUrl?: string

  /**
   * HTML Tag to render the text elements as
   * @default p
   */
  as?: ElementType

  /**
   * Whether video should autoplay
   * @default true
   */
  autoPlay?: boolean

  /**
   * Whether video should loop
   * @default true
   */
  loop?: boolean

  /**
   * Whether video should be muted
   * @default true
   */
  muted?: boolean

  /**
   * Whether video should play inline
   * @default true
   */
  playsInline?: boolean

  /**
   * Alt text for image
   */
  alt?: string

  /**
   * Type of animation trigger
   * @default "hover"
   */
  triggerType?: "hover" | "ref" | "inView"

  /**
   * Reference to container element for inView trigger
   */
  containerRef?: React.RefObject<HTMLDivElement | null>

  /**
   * Options for useInView hook
   */
  useInViewOptionsProp?: UseInViewOptions

  /**
   * Custom animation variants
   */
  animationVariants?: {
    initial: Variants["initial"]
    animate: Variants["animate"]
  }

  /**
   * Allow tap/click toggle on touch/mobile screens while keeping hover on pointer devices
   * @default false
   */
  toggleOnMobileClick?: boolean

  /**
   * Optional class name for the root element
   */
  className?: string

  /**
   * Optional class name for the left text element
   */
  leftTextClassName?: string

  /**
   * Optional class name for the right text element
   */
  rightTextClassName?: string
}

export type MediaBetweenTextRef = {
  animate: () => void
  reset: () => void
}

export const MediaBetweenText = forwardRef<
  MediaBetweenTextRef,
  MediaBetweenTextProps
>(
  (
    {
      firstText,
      secondText,
      mediaUrl,
      mediaType,
      mediaContainerClassName,
      mediaClassName,
      fallbackUrl,
      as = "p",
      autoPlay = true,
      loop = true,
      muted = true,
      playsInline = true,
      alt,
      triggerType = "hover",
      toggleOnMobileClick = false,
      containerRef,
      useInViewOptionsProp = {
        once: true,
        amount: 0.5,
        root: containerRef,
      },
      animationVariants = {
        initial: { width: 0, opacity: 1 },
        animate: {
          width: "auto",
          opacity: 1,
          transition: { duration: 0.4, type: "spring", bounce: 0 },
        },
      },
      className,
      leftTextClassName,
      rightTextClassName,
    },
    ref
  ) => {
    const componentRef = useRef<HTMLDivElement>(null)
    const [isAnimating, setIsAnimating] = useState(false)

    const inViewResult = useInView(componentRef || containerRef, useInViewOptionsProp)
    const isInView = triggerType === 'inView' ? inViewResult : false
    const [isHovered, setIsHovered] = useState(false)
    const [isClickedOpen, setIsClickedOpen] = useState(false)

    useImperativeHandle(ref, () => ({
      animate: () => setIsAnimating(true),
      reset: () => setIsAnimating(false),
    }))

    const shouldAnimate =
      triggerType === "hover"
        ? isHovered || isClickedOpen
        : triggerType === "inView"
          ? isInView
          : triggerType === "ref"
            ? isAnimating
            : false

    const TextTag = as || 'p'

    const handleToggleMobile = () => {
      if (!toggleOnMobileClick) return
      if (typeof window !== "undefined" && window.innerWidth < 640) {
        setIsClickedOpen((prev) => !prev)
      }
    }

    return (
      <div
        className={cn("flex", className)}
        ref={componentRef}
        onClick={handleToggleMobile}
        onMouseEnter={() => {
          if (triggerType === "hover" && typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
            setIsHovered(true)
          }
        }}
        onMouseLeave={() => {
          if (triggerType === "hover" && typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
            setIsHovered(false)
          }
        }}
      >
        <motion.div layout className={leftTextClassName}>
          <TextTag>{firstText}</TextTag>
        </motion.div>
        <motion.div
          className={mediaContainerClassName}
          variants={animationVariants}
          initial="initial"
          animate={shouldAnimate ? "animate" : "initial"}
        >
          {mediaType === "video" ? (
            <video
              className="w-full h-full object-cover"
              autoPlay={autoPlay}
              loop={loop}
              muted={muted}
              playsInline={playsInline}
              poster={fallbackUrl}
            >
              <source src={mediaUrl} type="video/mp4" />
            </video>
          ) : (
            <div className="relative w-full h-full">
              <Image
                src={mediaUrl}
                alt={alt || `${firstText} ${secondText}`}
                fill
                sizes="(max-width: 768px) 100vw, 480px"
                className={cn("object-cover", mediaClassName)}
              />
            </div>
          )}
        </motion.div>
        <motion.div layout className={rightTextClassName}>
          <TextTag>{secondText}</TextTag>
        </motion.div>
      </div>
    )
  }
)

MediaBetweenText.displayName = "MediaBetweenText"

export default MediaBetweenText

'use client'

import React from 'react'
import { TextMorph as TorphTextMorph, type TextMorphProps } from 'torph/react'
import { cn } from '@/lib/utils'

export interface SmoothTextMorphProps extends TextMorphProps {
  spring?: boolean
}

/**
 * Standardized animated text & number morphing component for ThreadHome.
 * Powered by torph (Lochie Axon) with spring physics tuned to Emil Kowalski's guidelines.
 */
export function TextMorph({
  className,
  as = 'span',
  ease = { stiffness: 220, damping: 22 },
  respectReducedMotion = true,
  children,
  ...props
}: TextMorphProps) {
  return (
    <TorphTextMorph
      as={as}
      className={cn('inline-block tabular-nums', className)}
      ease={ease}
      respectReducedMotion={respectReducedMotion}
      {...props}
    >
      {children}
    </TorphTextMorph>
  )
}

export { useTextMorph } from 'torph/react'
export default TextMorph


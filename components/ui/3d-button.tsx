'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface ThreeDButtonProps {
  /** Resting text displayed in the button */
  label?: string
  /** Optional alternate text morphed in per-character on hover (defaults to label) */
  hoverLabel?: string
  /** Optional icon rendered cleanly before the text (e.g. submitted check icon) */
  leadingIcon?: ReactNode
  /** Disable hover sweep & depth lift when inactive */
  disabled?: boolean
  /** Click handler */
  onClick?: () => void
  /** Accessible label override */
  ariaLabel?: string
  /** Additional classes for outer button wrapper */
  className?: string
  /** Show trailing animated arrow (default: true when enabled) */
  showArrow?: boolean
}

function splitChars(text: string) {
  return Array.from(text).map((ch, idx) => (
    <span
      key={`${idx}-${ch}`}
      data-label={ch}
      style={{ '--i': idx + 1 } as CSSProperties}
    >
      {ch === ' ' ? '\u00A0' : ch}
    </span>
  ))
}

/**
 * 3D extruded obsidian tactile button inspired by 21st.dev `3d-button`,
 * styled with ThreadHome's `#27272a` palette, silver metallic outline sweep,
 * staggered character morph, and reduced-motion accessibility.
 */
export function ThreeDButton({
  label = 'Write a Review',
  hoverLabel,
  leadingIcon,
  disabled = false,
  onClick,
  ariaLabel,
  className,
  showArrow = true,
}: ThreeDButtonProps) {
  const secondaryText = hoverLabel ?? label

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      className={cn('th-3d-btn', className)}
    >
      <span className="th-3d-btn__bg" aria-hidden="true" />

      <svg
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 342 208"
        aria-hidden="true"
        className="th-3d-btn__splash"
      >
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          d="M54.1054 99.7837C54.1054 99.7837 40.0984 90.7874 26.6893 97.6362C13.2802 104.485 1.5 97.6362 1.5 97.6362"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          d="M285.273 99.7841C285.273 99.7841 299.28 90.7879 312.689 97.6367C326.098 104.486 340.105 95.4893 340.105 95.4893"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          strokeOpacity="0.35"
          d="M281.133 64.9917C281.133 64.9917 287.96 49.8089 302.934 48.2295C317.908 46.6501 319.712 36.5272 319.712 36.5272"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          strokeOpacity="0.35"
          d="M281.133 138.984C281.133 138.984 287.96 154.167 302.934 155.746C317.908 157.326 319.712 167.449 319.712 167.449"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          d="M230.578 57.4476C230.578 57.4476 225.785 41.5051 236.061 30.4998C246.337 19.4945 244.686 12.9998 244.686 12.9998"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          d="M230.578 150.528C230.578 150.528 225.785 166.471 236.061 177.476C246.337 188.481 244.686 194.976 244.686 194.976"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          strokeOpacity="0.35"
          d="M170.392 57.0278C170.392 57.0278 173.89 42.1322 169.571 29.54C165.252 16.9478 168.751 2.05227 168.751 2.05227"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          strokeOpacity="0.35"
          d="M170.392 150.948C170.392 150.948 173.89 165.844 169.571 178.436C165.252 191.028 168.751 205.924 168.751 205.924"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          d="M112.609 57.4476C112.609 57.4476 117.401 41.5051 107.125 30.4998C96.8492 19.4945 98.5 12.9998 98.5 12.9998"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          d="M112.609 150.528C112.609 150.528 117.401 166.471 107.125 177.476C96.8492 188.481 98.5 194.976 98.5 194.976"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          strokeOpacity="0.35"
          d="M62.2941 64.9917C62.2941 64.9917 55.4671 49.8089 40.4932 48.2295C25.5194 46.6501 23.7159 36.5272 23.7159 36.5272"
        />
        <path
          strokeLinecap="round"
          strokeWidth={2.5}
          strokeOpacity="0.35"
          d="M62.2941 145.984C62.2941 145.984 55.4671 161.167 40.4932 162.746C25.5194 164.326 23.7159 174.449 23.7159 174.449"
        />
      </svg>

      <span className="th-3d-btn__wrap">
        <span className="th-3d-btn__content">
          {leadingIcon && <span className="shrink-0 flex items-center">{leadingIcon}</span>}

          <span className="th-3d-btn__label">
            <span className="th-3d-btn__char th-3d-btn__state-1">
              {splitChars(label)}
            </span>
            <span className="th-3d-btn__char th-3d-btn__state-2" aria-hidden="true">
              {splitChars(secondaryText)}
            </span>
          </span>

          {showArrow && !disabled && (
            <span className="th-3d-btn__icon" aria-hidden="true">
              <span />
            </span>
          )}
        </span>
      </span>
    </button>
  )
}

export const Component = ThreeDButton
export default ThreeDButton

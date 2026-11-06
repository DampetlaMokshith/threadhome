import * as React from 'react'

export interface Menu09IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string
  primaryColor?: string
  secondaryColor?: string
  strokeWidth?: number | string
}

/**
 * Exact replica of Menu09Icon with Dual Tone (Stroke 2):
 * - Top line: Muted grey (#939393 / secondary)
 * - Bottom line: Solid deep black (#000000 / primary)
 * - Stroke: 2, rounded caps (strokeLinecap="round")
 */
export function Menu09DuotoneIcon({
  size = 24,
  primaryColor = '#000000',
  secondaryColor = '#939393',
  strokeWidth = 2,
  className,
  ...props
}: Menu09IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      {/* Top Bar - Dual Tone Muted Grey */}
      <path
        d="M4 8.5L20 8.5"
        stroke={secondaryColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bottom Bar - Dual Tone Deep Black */}
      <path
        d="M4 15.5L20 15.5"
        stroke={primaryColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/**
 * Hugeicons-compatible tuple definition for <HugeiconsIcon icon={Menu09Duotone} />
 */
export const Menu09Duotone = [
  [
    'path',
    {
      d: 'M4 8.5L20 8.5',
      stroke: '#939393',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      strokeWidth: '2',
      key: '0',
    },
  ],
  [
    'path',
    {
      d: 'M4 15.5L20 15.5',
      stroke: '#000000',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      strokeWidth: '2',
      key: '1',
    },
  ],
] as const

export default Menu09DuotoneIcon


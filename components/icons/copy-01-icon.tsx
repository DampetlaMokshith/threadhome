import * as React from 'react'

export interface Copy01DuotoneIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string
  primaryColor?: string
  secondaryColor?: string
}

/**
 * Dual-tone filled variant of Hugeicons Copy01Icon:
 * - Back squircle: solid black fill (#000000)
 * - Front squircle: solid neutral grey fill (#939393) with clean masked gap
 */
export function Copy01DuotoneIcon({
  size = 24,
  primaryColor = '#000000',
  secondaryColor = '#939393',
  className,
  ...props
}: Copy01DuotoneIconProps) {
  const maskId = React.useId()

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
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <path
            d="M7.5 14.5C7.5 11.2002 7.5 9.55025 8.52513 8.52513C9.55025 7.5 11.2002 7.5 14.5 7.5C17.7998 7.5 19.4497 7.5 20.4749 8.52513C21.5 9.55025 21.5 11.2002 21.5 14.5C21.5 17.7998 21.5 19.4497 20.4749 20.4749C19.4497 21.5 17.7998 21.5 14.5 21.5C11.2002 21.5 9.55025 21.5 8.52513 20.4749C7.5 19.4497 7.5 17.7998 7.5 14.5Z"
            fill="black"
            stroke="black"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </mask>
      </defs>

      {/* Back Squircle */}
      <path
        d="M2.5 9.5C2.5 6.20017 2.5 4.55025 3.52513 3.52513C4.55025 2.5 6.20017 2.5 9.5 2.5C12.7998 2.5 14.4497 2.5 15.4749 3.52513C16.5 4.55025 16.5 6.20017 16.5 9.5C16.5 12.7998 16.5 14.4497 15.4749 15.4749C14.4497 16.5 12.7998 16.5 9.5 16.5C6.20017 16.5 4.55025 16.5 3.52513 15.4749C2.5 14.4497 2.5 12.7998 2.5 9.5Z"
        fill={primaryColor}
        mask={`url(#${maskId})`}
      />

      {/* Front Squircle */}
      <path
        d="M7.5 14.5C7.5 11.2002 7.5 9.55025 8.52513 8.52513C9.55025 7.5 11.2002 7.5 14.5 7.5C17.7998 7.5 19.4497 7.5 20.4749 8.52513C21.5 9.55025 21.5 11.2002 21.5 14.5C21.5 17.7998 21.5 19.4497 20.4749 20.4749C19.4497 21.5 17.7998 21.5 14.5 21.5C11.2002 21.5 9.55025 21.5 8.52513 20.4749C7.5 19.4497 7.5 17.7998 7.5 14.5Z"
        fill={secondaryColor}
      />
    </svg>
  )
}

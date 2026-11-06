import * as React from 'react'

export interface CabinetIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string
  color?: string
  doorColor?: string
  handleColor?: string
}

export function CabinetIcon({
  size = 24,
  color = '#000000',
  doorColor = '#939393',
  handleColor,
  className,
  ...props
}: CabinetIconProps) {
  const actualHandleColor = handleColor ?? color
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
      {/* Left Cabinet Door */}
      <path
        d="M6 2.5H11.2C11.45 2.5 11.6 2.65 11.6 2.9V14.1C11.6 14.35 11.45 14.5 11.2 14.5H2.4C2.15 14.5 2 14.35 2 14.1V6.5C2 4.29 3.79 2.5 6 2.5Z"
        fill={doorColor}
      />
      {/* Right Cabinet Door */}
      <path
        d="M12.4 2.9C12.4 2.65 12.55 2.5 12.8 2.5H18C20.21 2.5 22 4.29 22 6.5V14.1C22 14.35 21.85 14.5 21.6 14.5H12.8C12.55 14.5 12.4 14.35 12.4 14.1V2.9Z"
        fill={doorColor}
      />
      {/* Left Handle */}
      <rect x="8.3" y="7.1" width="1.4" height="2.5" rx="0.7" fill={actualHandleColor} />
      {/* Right Handle */}
      <rect x="14.3" y="7.1" width="1.4" height="2.5" rx="0.7" fill={actualHandleColor} />

      {/* Bottom Frame / Cradle */}
      <path
        d="M2.35 14.5V15.6C2.35 16.65 3.2 17.5 4.25 17.5H19.75C20.8 17.5 21.65 16.65 21.65 15.6V14.5"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Left Leg */}
      <path
        d="M5.8 17.5L4.7 21"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Right Leg */}
      <path
        d="M18.2 17.5L19.3 21"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  )
}

export const Cabinet01Icon = CabinetIcon
export default CabinetIcon


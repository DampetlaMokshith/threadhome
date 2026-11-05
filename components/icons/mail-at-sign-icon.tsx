import * as React from 'react'

export interface MailAtSignIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string
  color?: string
  envelopeColor?: string
}

export function MailAtSignIcon({
  size = 20,
  color = '#000000',
  envelopeColor = '#939393',
  className,
  ...props
}: MailAtSignIconProps) {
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
      {/* Envelope Flap - Solid filled curved flap in brand grey (#939393) */}
      <path
        d="M3 6.5C3 4.57 4.57 3 6.5 3H17.5C19.43 3 21 4.57 21 6.5V7C21 7.6 20.68 8.16 20.16 8.46L13.16 12.46C12.44 12.87 11.56 12.87 10.84 12.46L3.84 8.46C3.32 8.16 3 7.6 3 7V6.5Z"
        fill={envelopeColor}
      />

      {/* Envelope Body Outline - Thick stroke with rounded corners in brand grey (#939393) */}
      <path
        d="M3 8V14.5C3 16.71 4.79 18.5 7 18.5H11.5M21 8V11"
        stroke={envelopeColor}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bold @ Sign in solid black (#000000) */}
      <path
        d="M18 22.25C18.4142 22.25 18.75 21.9142 18.75 21.5C18.75 21.0858 18.4142 20.75 18 20.75V21.5V22.25ZM19.5 17.5H18.75C18.75 17.9142 18.4142 18.25 18 18.25V19V19.75C19.2426 19.75 20.25 18.7426 20.25 17.5H19.5ZM18 19V18.25C17.5858 18.25 17.25 17.9142 17.25 17.5H16.5H15.75C15.75 18.7426 16.7574 19.75 18 19.75V19ZM16.5 17.5H17.25C17.25 17.0858 17.5858 16.75 18 16.75V16V15.25C16.7574 15.25 15.75 16.2574 15.75 17.5H16.5ZM18 16V16.75C18.4142 16.75 18.75 17.0858 18.75 17.5H19.5H20.25C20.25 16.2574 19.2426 15.25 18 15.25V16ZM18 21.5V20.75C16.2051 20.75 14.75 19.2949 14.75 17.5H14H13.25C13.25 20.1234 15.3766 22.25 18 22.25V21.5ZM14 17.5H14.75C14.75 15.7051 16.2051 14.25 18 14.25V13.5V12.75C15.3766 12.75 13.25 14.8766 13.25 17.5H14ZM18 13.5V14.25C19.7949 14.25 21.25 15.7051 21.25 17.5H22H22.75C22.75 14.8766 20.6234 12.75 18 12.75V13.5ZM19.5 17.5H18.75V18.2539H19.5H20.25V17.5H19.5ZM19.5 18.2539H18.75C18.75 19.3563 19.6437 20.25 20.7461 20.25V19.5V18.75C20.4721 18.75 20.25 18.5279 20.25 18.2539H19.5ZM22 17.5H21.25C21.25 17.8836 21.2012 18.2539 21.0875 18.5015C21.0348 18.6163 20.9826 18.6724 20.9453 18.6997C20.9162 18.721 20.8634 18.75 20.7461 18.75V19.5V20.25C21.1569 20.25 21.5249 20.1338 21.8299 19.9111C22.1266 19.6944 22.3219 19.4078 22.4507 19.1274C22.6999 18.5846 22.75 17.955 22.75 17.5H22Z"
        fill={color}
      />
    </svg>
  )
}

export const MailAtSign02Icon = MailAtSignIcon
export default MailAtSignIcon


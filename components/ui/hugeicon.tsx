import * as React from "react"
import {
  HugeiconsIcon,
  type HugeiconsProps,
  type IconSvgElement,
} from "@hugeicons/react"

export interface HugeIconProps extends Omit<HugeiconsProps, "icon"> {
  icon: IconSvgElement
}

/**
 * Standardized Hugeicons wrapper for ThreadHome
 * Defaults to 1.5 strokeWidth and 20px size (overridable by Tailwind className or props)
 */
export const HugeIcon = React.forwardRef<SVGSVGElement, HugeIconProps>(
  ({ icon, size = 20, strokeWidth = 1.5, className, ...props }, ref) => {
    return (
      <HugeiconsIcon
        ref={ref}
        icon={icon}
        size={size}
        strokeWidth={strokeWidth}
        className={className}
        {...props}
      />
    )
  }
)

HugeIcon.displayName = "HugeIcon"

export { HugeiconsIcon }
export type { IconSvgElement, HugeiconsProps }


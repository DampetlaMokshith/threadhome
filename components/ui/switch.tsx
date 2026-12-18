"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"
import { sound } from "@/lib/sound"

function Switch({
  className,
  onCheckedChange,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      onCheckedChange={(checked) => {
        sound.toggle(checked)
        onCheckedChange?.(checked)
      }}
      className={cn(
        "peer data-[state=checked]:bg-neutral-950 data-[state=unchecked]:bg-neutral-200/90 focus-visible:border-ring focus-visible:ring-ring/40 inline-flex h-[22px] w-10 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 shadow-2xs transition-colors duration-200 ease-out outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          "bg-white pointer-events-none block size-[18px] rounded-full shadow-xs ring-0 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[state=checked]:translate-x-[18px] data-[state=unchecked]:translate-x-0"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }

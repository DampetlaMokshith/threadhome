import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-neutral-400 selection:bg-black selection:text-white border-neutral-200 flex h-10 w-full min-w-0 rounded-xl border bg-white px-3.5 py-2 text-base sm:text-sm text-foreground shadow-2xs transition-[border-color,box-shadow] duration-150 ease-out outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-500",
        "focus-visible:border-neutral-900 focus-visible:ring-[3px] focus-visible:ring-neutral-900/10",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    />
  )
}

export { Input }

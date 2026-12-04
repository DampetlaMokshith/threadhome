"use client"

import { useEffect, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkCircle01Icon,
  InformationCircleIcon,
  Alert02Icon,
  CancelCircleIcon,
  Loading03Icon,
} from "@hugeicons/core-free-icons"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)")
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position={isMobile ? "top-center" : "bottom-center"}
      className="toaster group"
      icons={{
        success: (
          <div className="flex items-center justify-center size-5 rounded-full bg-emerald-500/10 text-emerald-400   shrink-0">
            <HugeiconsIcon icon={CheckmarkCircle01Icon} className="size-5" />
          </div>
        ),
        info: (
          <div className="flex items-center justify-center size-5 rounded-full bg-blue-500/10 text-blue-400  shrink-0">
            <HugeiconsIcon icon={InformationCircleIcon} className="size-5" />
          </div>
        ),
        warning: (
          <div className="flex items-center justify-center size-5 rounded-full bg-amber-500/10 text-amber-400 shrink-0">
            <HugeiconsIcon icon={Alert02Icon} className="size-5" />
          </div>
        ),
        error: (
          <div className="flex items-center justify-center size-5 rounded-full bg-rose-500/10 text-rose-400 shrink-0">
            <HugeiconsIcon icon={CancelCircleIcon} className="size-5" />
          </div>
        ),
        loading: (
          <div className="flex items-center justify-center size-5 rounded-full bg-neutral-800 text-neutral-300 shrink-0">
            <HugeiconsIcon icon={Loading03Icon} className="size-5 animate-spin" />
          </div>
        ),
      }}
      style={
        {
          "--normal-bg": "#09090b",
          "--normal-text": "#ffffff",
          "--normal-border": "rgba(255, 255, 255, 0.12)",
          "--border-radius": "14px",
        } as React.CSSProperties
      }
      toastOptions={{
        duration: isMobile ? 2800 : undefined,
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-neutral-950/95 group-[.toaster]:text-white group-[.toaster]:border group-[.toaster]:border-neutral-800 group-[.toaster]:shadow-lg group-[.toaster]:shadow-black/25 group-[.toaster]:rounded-[14px] group-[.toaster]:px-4.5 group-[.toaster]:py-3 group-[.toaster]:gap-3 group-[.toaster]:backdrop-blur-md group-[.toaster]:font-sans group-[.toaster]:items-center",
          title: "text-[13.5px] font-medium tracking-tight text-white leading-snug",
          description: "text-xs text-neutral-400 font-normal leading-snug",
          actionButton:
            "group-[.toast]:bg-white group-[.toast]:text-neutral-950 hover:group-[.toast]:bg-neutral-200 group-[.toast]:rounded-[10px] group-[.toast]:px-3.5 group-[.toast]:py-1.5 group-[.toast]:text-xs group-[.toast]:font-medium transition-all active:scale-95 group-[.toast]:shrink-0 group-[.toast]:shadow-xs group-[.toast]:cursor-pointer group-[.toast]:ml-auto",
          cancelButton:
            "group-[.toast]:bg-neutral-800 group-[.toast]:text-neutral-300 hover:group-[.toast]:bg-neutral-700 group-[.toast]:rounded-[10px] group-[.toast]:px-3.5 group-[.toast]:py-1.5 group-[.toast]:text-xs group-[.toast]:font-medium transition-all active:scale-95 group-[.toast]:shrink-0 group-[.toast]:cursor-pointer",
          closeButton:
            "group-[.toast]:rounded-[8px] group-[.toast]:bg-neutral-900 group-[.toast]:border-neutral-800 group-[.toast]:text-neutral-400 group-[.toast]:hover:text-white",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

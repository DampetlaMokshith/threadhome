"use client";

import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import * as React from "react";

import { cn } from "@/lib/utils";

const TooltipProvider = ({
  delayDuration = 200,
  skipDelayDuration = 300,
  ...props
}: React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Provider>) => (
  <TooltipPrimitive.Provider
    delayDuration={delayDuration}
    skipDelayDuration={skipDelayDuration}
    {...props}
  />
);

const Tooltip = TooltipPrimitive.Root;

const TooltipTrigger = TooltipPrimitive.Trigger;

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & {
    showArrow?: boolean;
  }
>(({ className, sideOffset = 6, showArrow = true, ...props }, ref) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        // Vibrant Design Replica: Sleek obsidian black, crisp white text, delicate hairline border, rich shadow (desktop hover only)
        "relative z-[9999] hidden sm:inline-flex [@media(hover:none)]:!hidden w-fit max-w-xs items-center gap-1.5 rounded-[6px] bg-[#09090b] px-2.5 py-1.5 text-[12px] font-medium leading-none text-white shadow-xl shadow-black/30 border border-white/10 select-none",
        // Smooth entrance & exit animations (instant when skipping delay between adjacent tooltips)
        "animate-in fade-in-0 zoom-in-95 duration-150 data-[state=instant-open]:duration-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100",
        "data-[side=bottom]:slide-in-from-top-1.5 data-[side=top]:slide-in-from-bottom-1.5 data-[side=left]:slide-in-from-right-1.5 data-[side=right]:slide-in-from-left-1.5",
        // Kbd shortcut styling embedded inside tooltip
        "[&_kbd]:ml-1.5 [&_kbd]:inline-flex [&_kbd]:items-center [&_kbd]:px-1.5 [&_kbd]:py-0.5 [&_kbd]:rounded-[4px] [&_kbd]:text-[10px] [&_kbd]:font-mono [&_kbd]:font-medium [&_kbd]:bg-white/15 [&_kbd]:text-white/85 [&_kbd]:border [&_kbd]:border-white/10",
        className,
      )}
      {...props}
    >
      {props.children}
      {showArrow && (
        <TooltipPrimitive.Arrow
          width={10}
          height={5}
          className="fill-[#09090b] drop-shadow-[0_-1px_0_rgba(255,255,255,0.12)]"
        />
      )}
    </TooltipPrimitive.Content>
  </TooltipPrimitive.Portal>
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export interface AppTooltipProps {
  content: React.ReactNode;
  shortcut?: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  showArrow?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  delayDuration?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Universal Tooltip component replicating Vibrant Design aesthetics.
 * Wraps any trigger element with instant hover sequence, smooth slide/fade, and kbd support.
 */
export function AppTooltip({
  content,
  shortcut,
  side = "top",
  align = "center",
  sideOffset = 6,
  showArrow = true,
  open,
  defaultOpen,
  onOpenChange,
  delayDuration,
  className,
  children,
}: AppTooltipProps) {
  if (!content) return <>{children}</>;

  return (
    <Tooltip
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      delayDuration={delayDuration}
    >
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side={side}
        align={align}
        sideOffset={sideOffset}
        showArrow={showArrow}
        className={className}
      >
        <span>{content}</span>
        {shortcut && <kbd>{shortcut}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };

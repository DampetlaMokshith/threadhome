import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SentIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

export interface InteractiveHoverButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text?: string;
  icon?: React.ReactNode;
}

const InteractiveHoverButton = React.forwardRef<
  HTMLButtonElement,
  InteractiveHoverButtonProps
>(({ text = "Share", icon, children, className, ...props }, ref) => {
  const label = children ?? text;
  const IconNode = icon ?? <HugeiconsIcon icon={SentIcon} className="size-4 shrink-0" />;

  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "group relative inline-flex h-7 w-fit cursor-pointer items-center justify-center overflow-hidden rounded-[10px] border border-neutral-200 bg-white px-4 py-2 text-center text-xs font-medium text-neutral-900 shadow-xs transition-all duration-300 hover:border-black active:scale-95",
        className
      )}
      {...props}
    >
      {/* Resting state: SentIcon + text */}
      <span className="inline-flex items-center gap-1.5 translate-x-0 transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
        <span className="text-neutral-800 transition-colors">
          {IconNode}
        </span>
        <span className="tracking-tight">{label}</span>
      </span>

      {/* Hover state: text + SentIcon in white */}
      <div className="absolute inset-0 z-10 flex h-full w-full translate-x-12 items-center justify-center gap-1.5 text-white opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100">
        <span className="tracking-tight">{label}</span>
        <span>{IconNode}</span>
      </div>

      {/* Expanding black background circle from the icon location */}
      <div className="pointer-events-none absolute left-4 top-1/2 size-2 -translate-y-1/2 scale-0 rounded-full bg-black transition-transform duration-300 ease-out group-hover:scale-[45]" />
    </button>
  );
});

InteractiveHoverButton.displayName = "InteractiveHoverButton";

export default InteractiveHoverButton;
export { InteractiveHoverButton };

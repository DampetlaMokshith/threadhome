"use client";

import { forwardRef, useState, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@/components/ui/hugeicon";
import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { AppTooltip } from "@/components/ui/tooltip";
import { TextMorph } from "@/components/ui/text-morph";
import { sound } from "@/lib/sound";

export type QuantityStepperButtonProps = Readonly<
  {
    value?: number;
    defaultValue?: number;
    min?: number;
    max?: number;
    onChange?: (value: number) => void;
    size?: "sm" | "default" | "lg";
    disabled?: boolean;
  } & Omit<ComponentPropsWithoutRef<"div">, "onChange">
>;

// Quantity stepper — minus, count, plus in one inline control.
// Exact replica from OpenSource UI (opensourceui.in/components/quantity-stepper-button)
export const QuantityStepperButton = forwardRef<
  HTMLDivElement,
  QuantityStepperButtonProps
>(
  (
    {
      className,
      value: valueProp,
      defaultValue = 1,
      min = 0,
      max = 99,
      onChange,
      size = "default",
      disabled = false,
      ...props
    },
    ref,
  ) => {
    const isControlled = valueProp !== undefined;
    const [internalValue, setInternalValue] = useState(defaultValue);
    const value = isControlled ? valueProp : internalValue;

    const update = (next: number) => {
      if (disabled) return;
      const clamped = Math.min(max, Math.max(min, next));
      if (clamped !== value) {
        sound.tick();
      }
      if (!isControlled) {
        setInternalValue(clamped);
      }
      onChange?.(clamped);
    };

    // Raised key: layered drop shadows below, white bevel on top, shaded
    // bottom edge. Pressing sinks it and flips the shadows inward.
    const keyClass = cn(
      "group flex cursor-pointer items-center justify-center rounded-lg bg-neutral-50 text-neutral-600 transition-[box-shadow,color,transform,background-color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)]",
      "shadow-[0_1px_1px_rgba(0,0,0,0.12),0_2px_3px_rgba(0,0,0,0.1),0_4px_8px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-2px_3px_rgba(0,0,0,0.1),inset_1px_0_1px_rgba(255,255,255,0.25),inset_-1px_0_1px_rgba(255,255,255,0.25)]",
      "hover:text-neutral-900",
      "active:bg-neutral-100 active:shadow-[0_1px_1px_rgba(0,0,0,0.06),inset_0_1px_1px_rgba(0,0,0,0.06),inset_0_2px_3px_rgba(0,0,0,0.03),inset_0_-2px_3px_rgba(0,0,0,0.05)]",
      "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-neutral-300 disabled:shadow-none",
      size === "sm" ? "w-7 rounded-[7px]" : size === "lg" ? "w-12 rounded-[10px]" : "w-10 rounded-[8px]",
    );

    // Soft cast shadow under the glyph — 3D lift, no hard outline rim.
    const iconClass = cn(
      "shrink-0 filter-[drop-shadow(0_1px_1px_rgba(0,0,0,0.22))_drop-shadow(0_2px_3px_rgba(0,0,0,0.12))]",
      "group-disabled:filter-none",
    );

    const iconSize = size === "sm" ? 12 : size === "lg" ? 18 : 15;

    return (
      <div
        ref={ref}
        data-slot="quantity-stepper-button"
        className={cn(
          "inline-flex items-stretch gap-1 bg-neutral-100 select-none",
          "shadow-[inset_0_1px_2px_rgba(0,0,0,0.08),inset_0_2px_4px_rgba(0,0,0,0.05),inset_0_-2px_3px_rgba(0,0,0,0.06),0_1px_0_rgba(255,255,255,0.9)]",
          size === "sm" ? "h-8 rounded-[10px] p-[3px] text-xs" : size === "lg" ? "h-13 rounded-2xl p-1.5 text-base" : "h-11 rounded-[10px] p-1 text-xs",
          disabled && "opacity-50 pointer-events-none",
          className,
        )}
        {...props}
      >
        <AppTooltip content="Decrease quantity" side="top">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={disabled || value <= min}
            onClick={() => update(value - 1)}
            className={keyClass}
          >
            <HugeiconsIcon
              icon={MinusSignIcon}
              size={iconSize}
              strokeWidth={2.5}
              aria-hidden
              className={iconClass}
            />
          </button>
        </AppTooltip>

        <span
          className={cn(
            "flex items-center justify-center text-neutral-900 tabular-nums [text-shadow:0_1px_0_rgba(255,255,255,0.8)] font-medium",
            size === "sm" ? "min-w-7 px-1.5 text-xs" : size === "lg" ? "min-w-12 px-3 text-base" : "min-w-10 px-2 text-xs",
          )}
          aria-live="polite"
        >
          <TextMorph>{value}</TextMorph>
        </span>

        <AppTooltip content="Increase quantity" side="top">
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={disabled || value >= max}
            onClick={() => update(value + 1)}
            className={keyClass}
          >
            <HugeiconsIcon
              icon={PlusSignIcon}
              size={iconSize}
              strokeWidth={2.5}
              aria-hidden
              className={iconClass}
            />
          </button>
        </AppTooltip>
      </div>
    );
  },
);

QuantityStepperButton.displayName = "QuantityStepperButton";
export default QuantityStepperButton;


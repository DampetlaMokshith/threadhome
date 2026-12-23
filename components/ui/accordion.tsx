"use client"

import * as React from "react"
import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { HugeiconsIcon } from "@hugeicons/react"
import { ChevronDownIcon } from "@hugeicons/core-free-icons"

import { cn } from "@/lib/utils"

function Accordion({
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />
}

function AccordionItem({
  className,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("border-b last:border-b-0", className)}
      {...props}
    />
  )
}

function AccordionTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "focus-visible:border-ring focus-visible:ring-ring/50 flex flex-1 cursor-pointer touch-manipulation select-none [-webkit-tap-highlight-color:transparent] items-start justify-between gap-4 py-4 text-left text-sm font-medium transition-colors duration-150 outline-none hover:underline focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 [&[data-state=open]>svg]:rotate-180",
          className
        )}
        {...props}
      >
        {children}
        <HugeiconsIcon icon={ChevronDownIcon} className="text-muted-foreground pointer-events-none size-4 shrink-0 translate-y-0.5 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content
      data-slot="accordion-content"
      forceMount
      className="group/accordion-content grid grid-rows-[0fr] text-sm invisible [transition:grid-template-rows_240ms_cubic-bezier(0.23,1,0.32,1),visibility_0s_linear_240ms] data-[state=open]:grid-rows-[1fr] data-[state=open]:visible data-[state=open]:[transition:grid-template-rows_240ms_cubic-bezier(0.23,1,0.32,1),visibility_0s_linear_0s] motion-reduce:[transition:none]"
      {...props}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "pt-0 pb-4 opacity-0 -translate-y-1 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-[state=open]/accordion-content:opacity-100 group-data-[state=open]/accordion-content:translate-y-0 motion-reduce:transition-none motion-reduce:translate-y-0",
            className
          )}
        >
          {children}
        </div>
      </div>
    </AccordionPrimitive.Content>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }

"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { Mail01Icon } from "@hugeicons/core-free-icons";
import { DotMap } from "@/components/dithercn/dot-map";

// Exact replica of Image 2 markers (SFO, NYC, GRU, LHR, LOS, SIN, NRT, SYD)
const AIRPORTS = [
  { at: [37.62, -122.38], label: "SFO" },
  { at: [40.71, -74.01], label: "NYC" },
  { at: [-23.43, -46.47], label: "GRU" },
  { at: [51.47, -0.45], label: "LHR" },
  { at: [6.58, 3.32], label: "LOS" },
  { at: [1.36, 103.99], label: "SIN" },
  { at: [35.77, 140.39], label: "NRT" },
  { at: [-33.95, 151.18], label: "SYD" },
] as const;

// Exact replica of Image 2 connecting arcs
const ARCS = [
  { from: [37.62, -122.38], to: [51.47, -0.45] },
  { from: [51.47, -0.45], to: [35.77, 140.39] },
  { from: [51.47, -0.45], to: [6.58, 3.32] },
  { from: [40.71, -74.01], to: [-23.43, -46.47] },
  { from: [51.47, -0.45], to: [1.36, 103.99] },
  { from: [1.36, 103.99], to: [-33.95, 151.18] },
] as const;

export function Connect() {
  return (
    <div className="w-full flex flex-col gap-4 sm:gap-6">
      {/* Title, Subtitle, Contact Button and Mail only */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h3 className="type-display text-foreground text-2xl sm:text-2xl font-medium tracking-tight">
            Worldwide Assistance
          </h3>
          <p className="type-large-body text-muted-foreground font-normal text-base mt-1">
            Dedicated support hubs ready to assist you 24/7.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          
          <a
            href="mailto:support@threadhome.com"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-black/10 bg-white hover:bg-neutral-50 text-xs sm:text-sm font-medium text-foreground transition-colors shadow-2xs"
          >
            <HugeiconsIcon icon={Mail01Icon} size={16} />
            <span>support@threadhome.com</span>
          </a>
          <Link href="mailto:support@threadhome.com" target="_blank">
            <Button className="rounded-full shadow-xs px-5 py-2 font-medium">
              Contact Support
            </Button>
          </Link>
        </div>
      </div>

      {/* Dither Map - Zoomed & fixed hub view on mobile; full-spread replica on desktop */}
      <div className="w-full relative overflow-hidden sm:overflow-visible h-[215px] sm:h-auto rounded-2xl sm:rounded-none py-1 flex items-center justify-center sm:block">
        <div className="w-full origin-[56%_46%] scale-[1.75] sm:scale-100 pointer-events-none sm:pointer-events-auto">
          <DotMap
            markers={AIRPORTS}
            arcs={ARCS}
            accent="blue"
            color="grey"
            columns={160}
            shape="square"
            className="w-full h-auto"
          />
        </div>
      </div>
    </div>
  );
}

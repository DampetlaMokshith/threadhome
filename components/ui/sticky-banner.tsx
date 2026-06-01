"use client";
import React, { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { cn } from "@/lib/utils";

export const StickyBanner = ({
  className,
  children,
  hideOnScroll = false,
}: {
  className?: string;
  children: React.ReactNode;
  hideOnScroll?: boolean;
}) => {
  const [open, setOpen] = useState(true);
  const { scrollY } = useScroll();
  const pathname = usePathname();

  // Hide banner on studio pages - using useMemo to avoid setState in effect
  const isVisible = useMemo(() => {
    return !pathname.startsWith('/studio');
  }, [pathname]);

  useMotionValueEvent(scrollY, "change", (latest) => {
    if (hideOnScroll && latest > 40) {
      setOpen(false);
    } else {
      setOpen(true);
    }
  });

  // Don't render on studio pages
  if (!isVisible) return null;

  return (
    <motion.div
      className={cn(
        "fixed inset-x-0 top-0 z-[100] flex min-h-10 w-full items-center justify-center bg-transparent px-4 py-1",
        className,
      )}
      initial={false}
      animate={{
        y: open ? 0 : -100,
        opacity: open ? 1 : 0,
      }}
      transition={{
        duration: 0.3,
        ease: "easeInOut",
      }}
    >
      {children}
    </motion.div>
  );
};

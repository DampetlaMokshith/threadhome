"use client";

import { useEffect, useRef, useState } from "react";

export type NumberTickerProps = {
  end: number;
  start?: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: boolean;
  className?: string;
};

export function NumberTicker({
  end,
  start = 0,
  duration = 1.8,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = false,
  className,
}: NumberTickerProps) {
  const [value, setValue] = useState(end);
  const [hasStarted, setHasStarted] = useState(false);
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(end);
      setHasStarted(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setValue(start);
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [start, end]);

  useEffect(() => {
    if (!hasStarted) return;
    let frame: number;
    startTimeRef.current = null;

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;

      const progress = timestamp - startTimeRef.current;
      const percent = Math.min(progress / (duration * 1000), 1);

      // ease-out cubic for smooth deceleration
      const eased = 1 - Math.pow(1 - percent, 3);
      const current = start + (end - start) * eased;
      setValue(current);

      if (percent < 1) {
        frame = requestAnimationFrame(animate);
      } else {
        setValue(end);
      }
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [hasStarted, start, end, duration]);

  const formatted = locale
    ? Number(value.toFixed(decimals)).toLocaleString("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })
    : value.toFixed(decimals);

  return (
    <span ref={spanRef} className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

const NumberTickerDemo = () => {
  return (
    <div>
      <NumberTicker
        end={100}
        duration={4}
        className="text-foreground font-medium lg:text-5xl sm:text-4xl text-3xl"
      />
    </div>
  );
};

export default NumberTickerDemo;

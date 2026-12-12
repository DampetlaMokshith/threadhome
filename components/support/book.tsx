"use client";

import React from "react";
import Image from "next/image";
import { useResponsive } from "@/components/ui/use-responsive";

interface ResponsiveProp<T> {
  sm?: T;
  md?: T;
  lg?: T;
  xl?: T;
}

interface BookProps {
  title: string;
  variant?: "simple" | "stripe";
  width?: number | ResponsiveProp<number>;
  color?: string;
  textColor?: string;
  textured?: boolean;
  catalogUrl?: string;
  brandLogo?: string;
}

export const Book = ({
  title,
  variant = "simple", // eslint-disable-line @typescript-eslint/no-unused-vars
  width = 196,
  color = "#e5e7eb",
  textColor = "#000000",
  textured = false,
  catalogUrl,
  brandLogo
}: BookProps) => {
  const _width = useResponsive(width);
  const [isHovered, setIsHovered] = React.useState(false);

  const handleClick = () => {
    if (catalogUrl) {
      window.open(catalogUrl, '_blank');
    }
  };

  return (
    <div 
      className="inline-block w-fit group select-none touch-manipulation" 
      onClick={handleClick}
      onKeyDown={(e) => {
        if (catalogUrl && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleClick();
        }
      }}
      onMouseEnter={() => {
        if (typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
          setIsHovered(true);
        }
      }}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={() => setIsHovered(true)}
      onTouchEnd={() => setIsHovered(false)}
      onTouchCancel={() => setIsHovered(false)}
      role={catalogUrl ? "button" : undefined}
      tabIndex={catalogUrl ? 0 : undefined}
      style={{ cursor: catalogUrl ? 'pointer' : 'default', perspective: 900 }}
    >
      <div
        className="aspect-[49/60] w-fit relative duration-300 transition-transform ease-out"
        style={{ 
          transformStyle: "preserve-3d", 
          minWidth: _width, 
          containerType: "inline-size",
          transform: isHovered ? 'rotateY(-15deg)' : 'rotateY(0deg)'
        }}
      >
        <div
          className="flex flex-col h-full rounded-l-md rounded-r overflow-hidden bg-gray-200 shadow-lg relative after:absolute after:border after:border-gray-400 after:w-full after:h-full after:rounded-l-md after:rounded-r"
          style={{ width: _width }}
        >
          <div
            className="w-full relative overflow-hidden flex-1"
            style={{ background: color }}
          >
            <div className="absolute h-full w-[8.2%] mix-blend-overlay bg-gray-600 opacity-20" />
            {brandLogo && (
              <div className="absolute inset-0 flex items-center justify-center p-4">
                <Image 
                  src={brandLogo}
                  alt="Brand Logo"
                  width={80}
                  height={80}
                  className="object-contain opacity-90"
                  unoptimized
                />
              </div>
            )}
          </div>
          <div
            className="relative flex-1 bg-gradient-to-b from-white to-gray-100"
          >
            <div className="absolute h-full w-[8.2%] opacity-20 bg-gray-600" />
            <div
              className="flex flex-col w-full p-[6.1%] pl-[14.3%] justify-between h-full"
              style={{ containerType: "inline-size" }}
            >
              <span
                className="leading-[1.25em] tracking-[-.02em] text-balance font-medium text-[10.5cqw]"
                style={{ color: textColor }}
              >
                {title}
              </span>
              <svg className="scale-75 -ml-1 -mb-1" height="24" width="24" style={{ fill: textColor }}>
                <path d="M21,21H3L12,3Z" />
              </svg>
            </div>
          </div>
          {textured && (
            <div
              className="absolute top-0 left-0 inset-0 rotate-180 rounded-l-md rounded-r mix-blend-hard-light pointer-events-none bg-cover bg-no-repeat opacity-50 brightness-110" />
          )}
        </div>

        <div
          className="h-[calc(100%_-_2_*_3px)] w-[calc(29cqw_-_2px)] absolute top-[3px] bg-gradient-to-r from-gray-200 to-transparent"
          style={{
            transform: `translateX(calc(${_width} * 1px - 29cqw / 2 - 3px)) rotateY(90deg) translateX(calc(29cqw / 2))`
          }}
        />
        <div
          className="bg-gray-300 absolute left-0 top-0 rounded-l-md rounded-r h-full"
          style={{ width: _width, transform: "translateZ(calc(-1 * 29cqw))" }}
        />
      </div>
    </div>
  );
};

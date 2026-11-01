import { useEffect, useState } from "react";

const BREAKPOINTS = {
  SM: 0,
  MD: 600,
  LG: 960,
  XL: 1200
};

export interface ResponsiveValue<T> {
  sm?: T;
  md?: T;
  lg?: T;
  xl?: T;
}

export const useResponsive = <T,>(styles: ResponsiveValue<T> | T | undefined): T | undefined => {
  const [responsiveStyles, setResponsiveStyles] = useState<T | undefined>(() => {
    if (styles === undefined) return undefined;
    if (typeof styles !== "object" || styles === null) return styles as T;
    const obj = styles as ResponsiveValue<T>;
    return obj.xl ?? obj.lg ?? obj.md ?? obj.sm;
  });

  useEffect(() => {
    if (styles === undefined) return;

    const getResponsive = (currentStyles: ResponsiveValue<T> | T): T | undefined => {
      let current: T | undefined;
      if (typeof currentStyles === "object" && currentStyles !== null) {
        const obj = currentStyles as ResponsiveValue<T>;
        if (obj.sm && window.innerWidth >= BREAKPOINTS.SM) {
          current = obj.sm;
        }
        if (obj.md && window.innerWidth >= BREAKPOINTS.MD) {
          current = obj.md;
        }
        if (obj.lg && window.innerWidth >= BREAKPOINTS.LG) {
          current = obj.lg;
        }
        if (obj.xl && window.innerWidth >= BREAKPOINTS.XL) {
          current = obj.xl;
        }
      } else {
        current = currentStyles as T;
      }
      return current;
    };

    const listener = () => {
      setResponsiveStyles(getResponsive(styles));
    };

    listener();

    window.addEventListener("resize", listener);

    return () => {
      window.removeEventListener("resize", listener);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(styles)]);

  return responsiveStyles;
};

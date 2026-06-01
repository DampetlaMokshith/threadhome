'use client'

import { useState, useEffect } from 'react'

interface ScreenSize {
  width: number
  height: number
  lessThan: (breakpoint: 'sm' | 'md' | 'lg' | 'xl' | '2xl') => boolean
  greaterThan: (breakpoint: 'sm' | 'md' | 'lg' | 'xl' | '2xl') => boolean
}

const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
}

export default function useScreenSize(): ScreenSize {
  const [screenSize, setScreenSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  })

  useEffect(() => {
    const handleResize = () => {
      setScreenSize({
        width: window.innerWidth,
        height: window.innerHeight,
      })
    }

    window.addEventListener('resize', handleResize)
    handleResize() // Call on mount

    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const lessThan = (breakpoint: keyof typeof breakpoints) => {
    return screenSize.width < breakpoints[breakpoint]
  }

  const greaterThan = (breakpoint: keyof typeof breakpoints) => {
    return screenSize.width > breakpoints[breakpoint]
  }

  return {
    ...screenSize,
    lessThan,
    greaterThan,
  }
}

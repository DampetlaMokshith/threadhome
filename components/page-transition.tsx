'use client'

import { usePathname } from 'next/navigation'
import { ReactNode, useEffect, useRef, useState } from 'react'

interface PageTransitionProps {
  children: ReactNode
}

export function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname()
  const [isVisible, setIsVisible] = useState(true)
  const prevPathname = useRef(pathname)

  useEffect(() => {
    if (prevPathname.current !== pathname) {
      setIsVisible(false)
      const t = setTimeout(() => {
        prevPathname.current = pathname
        setIsVisible(true)
      }, 60)
      return () => clearTimeout(t)
    }
  }, [pathname])

  return (
    <div
      style={{
        opacity: isVisible ? 1 : 0,
        transition: 'opacity 0.15s ease-in-out',
      }}
    >
      {children}
    </div>
  )
}

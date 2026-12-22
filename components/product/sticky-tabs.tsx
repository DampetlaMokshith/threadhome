'use client'

import { useRef } from 'react'
import { motion } from 'framer-motion'
import { useSharedHoverIndicator } from '@/lib/use-shared-hover-indicator'

interface StickyTabsProps {
  tabs: Array<{ id: string; label: string }>
  activeTab: string
  onTabChange: (tabId: string) => void
}

export function StickyTabs({ tabs, activeTab, onTabChange }: StickyTabsProps) {
  const tabsRowRef = useRef<HTMLDivElement>(null)
  const hoverIndicatorRef = useRef<HTMLSpanElement>(null)
  const tabsKey = tabs.map((t) => t.id).join('|')

  useSharedHoverIndicator({
    containerRef: tabsRowRef,
    indicatorRef: hoverIndicatorRef,
    itemSelector: '[data-sticky-tab-item]',
    deps: [tabsKey, activeTab],
  })

  return (
    <div className="relative bg-white border-b border-black/[0.06] w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Wrapper with right-fade gradient to hint scrollability on mobile */}
        <div className="relative">
          <div className="flex items-center overflow-x-auto scrollbar-hide touch-pan-x snap-x snap-proximity sm:snap-none scroll-smooth">
            <div ref={tabsRowRef} className="relative flex items-center gap-1 sm:gap-2">
              <span
                ref={hoverIndicatorRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 z-0 rounded-[8px] bg-neutral-100/90 opacity-0 will-change-[transform,width,height]"
              />
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-sticky-tab-item
                    data-active={isActive ? 'true' : undefined}
                    onClick={(e) => {
                      onTabChange(tab.id)
                      if (window.innerWidth < 640) {
                        e.currentTarget.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        })
                      }
                    }}
                    className={`type-link relative z-[1] my-1.5 px-2.5 sm:px-3 py-1.5 rounded-[8px] transition-colors whitespace-nowrap cursor-pointer snap-start sm:snap-align-none focus-visible:outline-none ${
                      isActive ? 'text-black font-medium' : 'text-gray-500 hover:text-black focus-visible:text-black font-normal'
                    }`}
                  >
                    {tab.label}
                    {isActive && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute -bottom-1.5 left-1.5 right-1.5 h-0.5 bg-[#27272a]"
                        transition={{ type: 'tween', stiffness: 500, damping: 30 }}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
          {/* Right fade — mobile scroll hint, hidden on sm+ where all tabs fit */}
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent sm:hidden" />
        </div>
      </div>
    </div>
  )
}

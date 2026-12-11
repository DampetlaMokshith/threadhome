'use client'

import { motion } from 'framer-motion'

interface StickyTabsProps {
  tabs: Array<{ id: string; label: string }>
  activeTab: string
  onTabChange: (tabId: string) => void
}

export function StickyTabs({ tabs, activeTab, onTabChange }: StickyTabsProps) {
  return (
    <div className="relative bg-white border-b border-black/[0.06] w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Wrapper with right-fade gradient to hint scrollability on mobile */}
        <div className="relative">
          <div className="flex items-center gap-4 sm:gap-8 overflow-x-auto scrollbar-hide touch-pan-x snap-x snap-proximity sm:snap-none scroll-smooth">
            {tabs.map((tab, index) => (
              <button
                key={tab.id}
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
                className={`type-link relative py-3 sm:py-3.5 transition-colors whitespace-nowrap cursor-pointer snap-start sm:snap-align-none ${
                  index === 0 ? 'pr-2 pl-0' : 'px-1 sm:px-2'
                } ${
                  activeTab === tab.id ? 'text-black font-medium' : 'text-gray-500 hover:text-black font-normal'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-black"
                    transition={{ type: 'tween', stiffness: 500, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>
          {/* Right fade — mobile scroll hint, hidden on sm+ where all tabs fit */}
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent sm:hidden" />
        </div>
      </div>
    </div>
  )
}

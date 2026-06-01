'use client'

import { motion } from 'framer-motion'

interface StickyTabsProps {
  tabs: Array<{ id: string; label: string }>
  activeTab: string
  onTabChange: (tabId: string) => void
}

export function StickyTabs({ tabs, activeTab, onTabChange }: StickyTabsProps) {
  return (
    <div
      className="sticky top-38 left-0 right-0 z-30 bg-white border-b border-gray-200 transition-all duration-200"
    >
      <div className="max-w-7xl mx-auto px-2 sm:px-2 lg:px-0">
        {/* Wrapper with right-fade gradient to hint scrollability on mobile */}
        <div className="relative">
          <div className="flex items-center gap-4 sm:gap-8 overflow-x-auto scrollbar-hide">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative py-3 sm:py-4 px-1 sm:px-2 text-sm sm:text-base font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id ? 'text-black' : 'text-gray-600 hover:text-black'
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

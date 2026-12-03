import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sanity Studio',
  robots: {
    index: false,
    follow: false,
  },
}

/**
 * Studio Layout
 * This layout removes the sticky banner and footer from the Sanity Studio
 * The banner is now handled by the StickyBanner component itself
 */
export default function StudioLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}

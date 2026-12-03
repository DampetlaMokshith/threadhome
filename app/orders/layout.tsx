import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'My Orders',
  description: 'Track your ThreadHome appliance shipments, warranties, and order history.',
  robots: { index: false, follow: false },
}

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}

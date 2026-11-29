import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import { getTotalProductCountQuery } from '@/sanity/lib/queries'
import { AboutClient } from '@/components/about/about-client'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'About & Support',
  description:
    'Learn about ThreadHome, our 7-day easy return policy, 2-year appliance warranty, and contact our India customer support team.',
  alternates: {
    canonical: '/about',
  },
}

export default async function AboutPage() {
  const count = await client
    .fetch<number>(getTotalProductCountQuery)
    .catch(() => 0)

  return <AboutClient initialProductCount={count || 0} />
}

import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import { getActiveCouponQuery, getHomePromoCategoriesQuery } from '@/sanity/lib/queries'
import { getSiteUrl, serializeJsonLd } from '@/lib/seo'
import { HomeClient, type ActiveCoupon, type PromoCategory } from '@/components/home/home-client'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'ThreadHome — Flagship Home Appliances & Consumer Electronics',
  description:
    'Discover refrigerators, 4K smart TVs, and washing machines with free insured delivery across India, 7-day easy returns, and a 2-year warranty.',
  alternates: {
    canonical: '/',
  },
}

export default async function HomePage() {
  const siteUrl = getSiteUrl()

  const [categories, activeCoupon] = await Promise.all([
    client
      .fetch<PromoCategory[]>(getHomePromoCategoriesQuery)
      .catch(() => []),
    client
      .fetch<ActiveCoupon | null>(getActiveCouponQuery)
      .catch(() => null),
  ])

  const normalizedCategories = (categories || [])
    .filter((c) => c.slug && c.name)
    .map((c) => ({ ...c, name: c.name.trim() }))

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'ThreadHome',
      url: siteUrl,
      logo: `${siteUrl}/threadhome.svg`,
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'support@threadhome.in',
        telephone: '+91-80-4123-8900',
        contactType: 'customer service',
        areaServed: 'IN',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'ThreadHome',
      url: siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <HomeClient
        initialCategories={normalizedCategories}
        initialCoupon={activeCoupon}
      />
    </>
  )
}

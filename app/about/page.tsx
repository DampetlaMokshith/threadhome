import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import { getTotalProductCountQuery } from '@/sanity/lib/queries'
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildOrganizationSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import { ABOUT_FAQS } from '@/lib/store-faqs'
import { AboutClient } from '@/components/about/about-client'

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'About & Support — Warranty, Returns & FAQs',
  description:
    'Learn about ThreadHome Bengaluru, our 7-day easy return policy, complimentary 2-year appliance warranty, GST billing, and customer support.',
  canonical: '/about',
  keywords: [
    ...CORE_KEYWORDS,
    'ThreadHome customer support',
    'ThreadHome Bengaluru showroom',
    'appliance 2 year warranty India',
    'GST invoice appliances India',
  ],
})

export default async function AboutPage() {
  const siteUrl = getSiteUrl()
  const count = await client
    .fetch<number>(getTotalProductCountQuery)
    .catch(() => 0)

  const faqSchema = buildFaqSchema(ABOUT_FAQS)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        name: 'About ThreadHome & Customer Support',
        url: `${siteUrl}/about`,
        mainEntity: {
          '@id': `${siteUrl}/#organization`,
        },
      },
      buildOrganizationSchema(siteUrl),
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'About & Support', path: '/about' },
      ]),
      ...(faqSchema ? [faqSchema] : []),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <AboutClient initialProductCount={count || 0} />
    </>
  )
}

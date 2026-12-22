import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import {
  getAllBrandsQuery,
  getAllCategoriesQuery,
  getAllProductsQuery,
} from '@/sanity/lib/queries'
import {
  buildFaqSchema,
  buildOrganizationSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import { ABOUT_FAQS } from '@/lib/store-faqs'
import { HomeClient } from '@/components/home/home-client'
import type { HomeBrand, HomeCategory } from '@/components/home/home-sections'
import type { Product } from '@/types/product'

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'ThreadHome — Flagship Home Appliances & Smart TVs India',
  absoluteTitle: true,
  description:
    'Shop Samsung, LG, Sony & Dyson refrigerators, 4K smart TVs, and washing machines with free insured delivery across India, 7-day returns, and a 2-year warranty.',
  canonical: '/',
  keywords: [
    ...CORE_KEYWORDS,
    'Samsung Neo QLED 4K TV India',
    'LG washing machine India',
    'LG InstaView refrigerator',
  ],
})

export default async function HomePage() {
  const siteUrl = getSiteUrl()

  const [products, categories, brands] = await Promise.all([
    client.fetch<Product[]>(getAllProductsQuery).catch(() => []),
    client.fetch<HomeCategory[]>(getAllCategoriesQuery).catch(() => []),
    client.fetch<HomeBrand[]>(getAllBrandsQuery).catch(() => []),
  ])

  const normalizedCategories = (categories || []).filter(
    (c) => c.name && c.slug?.current
  )
  const normalizedBrands = (brands || []).filter(
    (b) => b.name && b.slug?.current
  )
  const activeProducts = (products || []).filter(
    (p) => p._id && p.slug?.current && p.shopifyProduct?.store
  )

  const featuredFirst = [
    ...activeProducts.filter((p) => p.isFeatured || p.isNewArrival),
    ...activeProducts.filter((p) => !p.isFeatured && !p.isNewArrival),
  ].slice(0, 8)

  const homeFaqSchema = buildFaqSchema(ABOUT_FAQS.slice(0, 4))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(siteUrl),
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'ThreadHome',
        url: siteUrl,
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${siteUrl}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      ...(homeFaqSchema ? [homeFaqSchema] : []),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <HomeClient
        products={featuredFirst}
        categories={normalizedCategories}
        brands={normalizedBrands}
      />
    </>
  )
}

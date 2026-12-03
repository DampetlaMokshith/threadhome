import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import { getAllProductsQuery } from '@/sanity/lib/queries'
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import { ProductsClient } from '@/components/products/products-client'
import type { Product } from '@/types/product'

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'Shop Home Appliances & 4K Smart TVs',
  description:
    'Browse the complete catalog of flagship refrigerators, 4K OLED & QLED smart TVs, and inverter washing machines with free insured delivery across India.',
  canonical: '/products',
  keywords: [
    ...CORE_KEYWORDS,
    'all appliances catalog',
    'smart TVs online India',
    'double door refrigerator India',
  ],
})

export default async function ProductsPage() {
  const siteUrl = getSiteUrl()
  const products = await client
    .fetch<Product[]>(getAllProductsQuery)
    .catch(() => [])

  const validProducts = (products || []).filter((p) => p?.slug?.current)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildCollectionPageSchema({
        siteUrl,
        name: 'All Home Appliances & Electronics — ThreadHome',
        description:
          'Complete curated catalog of refrigerators, 4K smart TVs, and washing machines available with free insured delivery across India.',
        path: '/products',
        items: validProducts.map((p) => ({
          name: p.title,
          url: `/products/${encodeURIComponent(p.slug.current)}`,
        })),
      }),
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'Products', path: '/products' },
      ]),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <ProductsClient initialProducts={validProducts} />
    </>
  )
}

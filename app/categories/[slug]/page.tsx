import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { PackageIcon } from '@hugeicons/core-free-icons'
import { BackButtonLink } from '@/components/ui/back-button-link'
import { client } from '@/sanity/lib/client'
import { getCategoryBySlugQuery, getProductsByCategoryQuery } from '@/sanity/lib/queries'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import { EmptyState } from '@/components/ui/empty-state'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import type { Product } from '@/types/product'
import { formatDisplayLabel } from '@/lib/utils'

interface Category {
  _id: string
  name: string
  slug: { current: string }
  image?: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
}

export const revalidate = 60

const getCategory = cache(async (slug: string) => {
  return client
    .fetch<Category | null>(getCategoryBySlugQuery, { slug })
    .catch(() => null)
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const category = await getCategory(slug)

  if (!category) {
    notFound()
  }

  const name = category.name.trim()
  const categoryImage = category.image
    ? getSanityImageUrl(category.image, { width: 1200, height: 630, fit: 'crop', quality: 85 })
    : undefined

  return buildPageMetadata({
    title: `${name} — Buy Online in India`,
    description:
      category.description ||
      `Shop flagship ${name} home appliances at ThreadHome with free insured express delivery across India, 7-day returns, and a 2-year warranty.`,
    canonical: `/categories/${encodeURIComponent(slug)}`,
    keywords: [
      name,
      `buy ${name} online India`,
      `best ${name} India`,
      ...CORE_KEYWORDS,
    ],
    ...(categoryImage ? { image: categoryImage } : {}),
  })
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const siteUrl = getSiteUrl()

  const [category, products] = await Promise.all([
    getCategory(slug),
    client.fetch<Product[]>(getProductsByCategoryQuery, { slug }).catch(() => []),
  ])

  if (!category) {
    notFound()
  }

  const displayName = category.name.trim()
  const categoryPath = `/categories/${encodeURIComponent(slug)}`
  const description =
    category.description || `Shop flagship ${displayName} home appliances at ThreadHome India.`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildCollectionPageSchema({
        siteUrl,
        name: `${displayName} — ThreadHome`,
        description,
        path: categoryPath,
        items: products
          .filter((p) => p?.slug?.current)
          .map((p) => ({
            name: p.title,
            url: `/products/${encodeURIComponent(p.slug.current)}`,
          })),
      }),
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'Categories', path: '/categories' },
        { name: displayName, path: categoryPath },
      ]),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb (desktop) + Back Navigation (mobile & smaller devices) */}
          <nav
            aria-label="Breadcrumb"
            className="hidden md:flex items-center gap-2 mb-6 text-sm text-muted-foreground"
          >
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/categories" className="hover:text-foreground transition-colors">Categories</Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground font-medium">{formatDisplayLabel(displayName)}</span>
          </nav>
          <div className="md:hidden mb-5">
            <BackButtonLink
              href="/categories"
              label="Back to All Categories"
            />
          </div>

          

          {/* Products Grid */}
          {products.length === 0 ? (
            <EmptyState
              icon={PackageIcon}
              titlePrimary="No products"
              titleMuted="yet"
              description="Products in this category will appear here soon."
              action={{ label: 'Browse All Products', href: '/products' }}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {products.map((product, index) => (
                <div key={product._id}>
                  <ProductCard product={product} priority={index < 3} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
      </div>
    </>
  )
}

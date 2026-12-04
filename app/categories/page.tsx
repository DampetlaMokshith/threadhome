import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronRightIcon, PackageIcon } from '@hugeicons/core-free-icons'
import { client } from '@/sanity/lib/client'
import { getAllCategoriesQuery } from '@/sanity/lib/queries'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'

interface Category {
  _id: string
  name: string
  slug: { current: string }
  image?: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
  displayOrder?: number
  isFeatured?: boolean
}

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'Shop by Category — Refrigerators, TVs & Washers',
  description:
    'Browse home appliances by category including inverter refrigerators, 4K OLED & QLED televisions, and washing machines with 2-year warranty at ThreadHome.',
  canonical: '/categories',
  keywords: [
    ...CORE_KEYWORDS,
    'refrigerator categories India',
    '4K smart television categories',
    'washing machine categories',
  ],
})

export default async function CategoriesPage() {
  const siteUrl = getSiteUrl()
  const categories = await client
    .fetch<Category[]>(getAllCategoriesQuery)
    .catch(() => [])

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildCollectionPageSchema({
        siteUrl,
        name: 'Shop by Category — ThreadHome',
        description:
          'Browse home appliance categories including refrigerators, smart TVs, and washing machines at ThreadHome.',
        path: '/categories',
        items: (categories || [])
          .filter((c) => c?.slug?.current)
          .map((c) => ({
            name: c.name.trim(),
            url: `/categories/${encodeURIComponent(c.slug.current)}`,
          })),
      }),
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'Categories', path: '/categories' },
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
          {/* Header */}
          <div className="mb-12">
            <h1 className="type-h2 text-[22px] leading-[1.2] tracking-[-0.02em] sm:text-[36px] sm:leading-[1.25] sm:tracking-[-0.9px] text-foreground mb-4">
              Shop by Category
            </h1>
            <p className="type-body text-gray-600">
              Browse products by category to find exactly what you need
            </p>
          </div>

          {/* Categories Grid */}
          {!categories || categories.length === 0 ? (
            <div className="text-center py-16">
              <HugeiconsIcon icon={PackageIcon} className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="type-title text-foreground mb-2">
                No categories found
              </h2>
              <p className="text-gray-600">
                Please check back later for category updates
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {categories.map((category) => (
                <div key={category._id}>
                  <Link href={`/categories/${category.slug.current}`}>
                    <div className="group relative bg-white border border-gray-200 rounded-[10px] overflow-hidden hover:shadow-md transition-all duration-300 h-full">
                      {/* Category Image */}
                      <div className="aspect-[4/3] relative bg-gray-50 overflow-hidden">
                        {category.image ? (
                          <Image
                            src={getSanityImageUrl(category.image, { width: 600, height: 400, fit: 'crop', quality: 85 })}
                            alt={category.name.trim()}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <HugeiconsIcon icon={PackageIcon} className="h-16 w-16 text-gray-300" />
                          </div>
                        )}
                      </div>

                      {/* Category Info */}
                      <div className="p-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                          <h2 className="type-large-body text-foreground group-hover:text-gray-700 transition-colors capitalize">
                            {category.name.trim()}
                          </h2>
                          <HugeiconsIcon icon={ChevronRightIcon} className="h-5 w-5 text-gray-400 group-hover:text-black group-hover:translate-x-1 transition-all" />
                        </div>
                        {category.description && (
                          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                            {category.description}
                          </p>
                        )}
                      </div>

                      {/* Featured Badge */}
                      {category.isFeatured && (
                        <div className="absolute top-3 left-3">
                          <span className="bg-black text-white text-xs font-medium px-2.5 py-1 rounded-md">
                            Featured
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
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

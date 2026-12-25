import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { PackageIcon } from '@hugeicons/core-free-icons'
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
import { EmptyState } from '@/components/ui/empty-state'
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
          </div>

          {/* Categories Grid */}
          {!categories || categories.length === 0 ? (
            <EmptyState
              icon={PackageIcon}
              titlePrimary="No categories"
              titleMuted="found"
              description="Please check back later for category updates."
            />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {categories.map((category) => (
                <Link
                  key={category._id}
                  href={`/categories/${category.slug.current}`}
                  className="group flex flex-col h-full  bg-white p-2 sm:p-3.5 transition-[border-color] duration-200"
                >
                  {/* Clean Studio Category Plinth */}
                  <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[10px] bg-[#fafaf9] border border-black/[0.04] overflow-hidden shrink-0">
                    {category.image ? (
                      <Image
                        src={getSanityImageUrl(category.image, { width: 640, quality: 85 })}
                        alt={category.name.trim()}
                        fill
                        className="object-contain mix-blend-multiply p-4 sm:p-5 scale-[1.05]"
                        sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <HugeiconsIcon icon={PackageIcon} className="size-12 text-neutral-300" />
                      </div>
                    )}
                  </div>

                  {/* Equal-Height Category Metadata & Kobbe-Style CTA */}
                  <div className="pt-2.5 sm:pt-3.5 px-1 sm:px-1.5 pb-1 flex-1 flex flex-col gap-1.5 sm:gap-2">
                    <h2 className="text-[14px] sm:text-[17px] font-medium leading-[1.35] sm:leading-[1.4] tracking-[0.006em] text-neutral-950 truncate group-hover:text-neutral-700 transition-colors">
                      {formatDisplayLabel(category.name)}
                    </h2>
                    <p className="text-[11px] sm:text-[13px] tracking-[0.008em] text-neutral-500 line-clamp-2 leading-[1.55] sm:leading-[1.6] min-h-[2.2rem] sm:min-h-[2.6rem]">
                      {category.description || `Browse ${formatDisplayLabel(category.name)} appliances`}
                    </p>
                    <div className="mt-auto pt-2">
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium leading-tight whitespace-nowrap text-neutral-900">
                        <span className="relative inline-flex overflow-hidden">
                          <span className="transition-transform duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-full">
                            Browse category
                          </span>
                          <span
                            className="transition-transform duration-500 ease-out motion-reduce:transition-none absolute inset-0 translate-y-full [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0"
                            aria-hidden="true"
                          >
                            Browse category
                          </span>
                        </span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          color="currentColor"
                          className="transition-transform duration-500 ease-out motion-reduce:transition-none shrink-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0.5"
                          strokeWidth="1.8"
                          stroke="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            d="M9 17.3497C9 17.3497 15.9383 17.8924 16.9154 16.9154C17.8924 15.9383 17.3496 9 17.3496 9M16.5 16.5L6.5 6.5"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="1.8"
                          />
                        </svg>
                      </span>
                    </div>
                  </div>
                </Link>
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

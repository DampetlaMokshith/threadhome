import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { PackageIcon } from '@hugeicons/core-free-icons'
import { client } from '@/sanity/lib/client'
import { getAllBrandsQuery } from '@/sanity/lib/queries'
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

interface Brand {
  _id: string
  name: string
  slug: { current: string }
  logo?: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
  isFeatured?: boolean
}

export const revalidate = 60

export const metadata: Metadata = buildPageMetadata({
  title: 'Shop by Brand — Flagship Electronics',
  description:
    'Explore authentic home appliances and consumer electronics from flagship brands like Samsung, LG, Sony, and Dyson at ThreadHome India.',
  canonical: '/brands',
  keywords: [
    ...CORE_KEYWORDS,
    'Samsung appliances India',
    'LG home appliances',
    'Sony Bravia TV',
    'Dyson air purifier India',
  ],
})

export default async function BrandsPage() {
  const siteUrl = getSiteUrl()
  const brands = await client
    .fetch<Brand[]>(getAllBrandsQuery)
    .catch(() => [])

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildCollectionPageSchema({
        siteUrl,
        name: 'Shop by Brand — ThreadHome',
        description:
          'Authorized showcase of flagship home appliance brands available at ThreadHome.',
        path: '/brands',
        items: (brands || [])
          .filter((b) => b?.slug?.current)
          .map((b) => ({
            name: b.name,
            url: `/brands/${encodeURIComponent(b.slug.current)}`,
          })),
      }),
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'Brands', path: '/brands' },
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
              Shop by Brand
            </h1>
          
          </div>

          {/* Brands Grid */}
          {!brands || brands.length === 0 ? (
            <EmptyState
              icon={PackageIcon}
              titlePrimary="No brands"
              titleMuted="found"
              description="Please check back later for brand updates."
            />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
              {brands.map((brand) => (
                <Link
                  key={brand._id}
                  href={`/brands/${brand.slug.current}`}
                  className="group flex flex-col h-full bg-white p-2 sm:p-3.5 transition-[border-color] duration-200"
                >
                  {/* Clean Studio Logo Plinth */}
                  <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[10px] bg-[#fafaf9] border border-black/[0.04] overflow-hidden flex items-center justify-center p-4 sm:p-8 shrink-0">
                    {brand.logo ? (
                      <div className="relative w-full h-full">
                        <Image
                          src={getSanityImageUrl(brand.logo, { width: 500, fit: 'max', quality: 90 })}
                          alt={brand.name}
                          fill
                          className="object-contain mix-blend-multiply"
                          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <HugeiconsIcon icon={PackageIcon} className="size-12 text-neutral-300" />
                    )}
                  </div>

                  {/* Equal-Height Brand Metadata & Kobbe-Style CTA */}
                  <div className="pt-2.5 sm:pt-3.5 px-1 sm:px-1.5 pb-1 flex-1 flex flex-col gap-1.5 sm:gap-2">
                    <h2 className="text-[14px] sm:text-[17px] font-medium leading-[1.35] sm:leading-[1.4] tracking-[0.006em] text-neutral-950 truncate group-hover:text-neutral-700 transition-colors">
                      {formatDisplayLabel(brand.name)}
                    </h2>
                    <p className="text-[11px] sm:text-[13px] tracking-[0.008em] text-neutral-500 line-clamp-2 leading-[1.55] sm:leading-[1.6] min-h-[2.2rem] sm:min-h-[2.6rem]">
                      {brand.description || `Explore ${formatDisplayLabel(brand.name)} home appliances`}
                    </p>
                    <div className="mt-auto pt-2">
                      <span className="inline-flex items-center gap-0.5 text-xs font-medium leading-tight whitespace-nowrap text-neutral-900">
                        <span className="relative inline-flex overflow-hidden">
                          <span className="transition-transform duration-500 ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-full">
                            Explore appliances
                          </span>
                          <span
                            className="transition-transform duration-500 ease-out motion-reduce:transition-none absolute inset-0 translate-y-full [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0"
                            aria-hidden="true"
                          >
                            Explore appliances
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

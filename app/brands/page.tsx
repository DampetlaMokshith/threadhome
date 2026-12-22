import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowRight01Icon, PackageIcon } from '@hugeicons/core-free-icons'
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
            <p className="type-body text-gray-600">
              Explore products from your favorite brands
            </p>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {brands.map((brand) => (
                <Link
                  key={brand._id}
                  href={`/brands/${brand.slug.current}`}
                  className="group h-full rounded-[20px] bg-[#f5f3f0] border border-black/[0.05] hover:border-black/[0.16] p-3.5 sm:p-4 flex flex-col justify-between transition-[border-color] duration-200"
                >
                  {/* Uniform White Logo Pedestal */}
                  <div className="relative aspect-[16/10] w-full rounded-[14px] bg-white border border-black/[0.04] flex items-center justify-center p-6 sm:p-7 overflow-hidden">
                    {brand.logo ? (
                      <div className="relative w-full h-full">
                        <Image
                          src={getSanityImageUrl(brand.logo, { width: 500, fit: 'max', quality: 90 })}
                          alt={brand.name}
                          fill
                          className="object-contain transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          loading="lazy"
                        />
                      </div>
                    ) : (
                      <HugeiconsIcon icon={PackageIcon} className="size-12 text-neutral-300" />
                    )}
                  </div>

                  {/* Brand Info */}
                  <div className="pt-3.5 px-1 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-base sm:text-lg font-medium text-foreground capitalize truncate">
                          {brand.name}
                        </h2>
                        {brand.isFeatured && (
                          <span className="rounded-full bg-white border border-black/[0.06] px-2 py-0.5 text-[10px] font-medium text-neutral-700 shrink-0">
                            Featured
                          </span>
                        )}
                      </div>
                      <span className="size-8 rounded-full bg-white text-foreground flex items-center justify-center shrink-0 group-hover:bg-[#27272a] group-hover:text-[#f5f5f5] transition-colors">
                        <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                      </span>
                    </div>
                    {brand.description && (
                      <p className="text-xs sm:text-[13px] text-muted-foreground line-clamp-2 leading-relaxed">
                        {brand.description}
                      </p>
                    )}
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

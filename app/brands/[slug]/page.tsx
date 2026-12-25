import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { PackageIcon } from '@hugeicons/core-free-icons'
import { BackButtonLink } from '@/components/ui/back-button-link'
import { client } from '@/sanity/lib/client'
import { getBrandBySlugQuery, getProductsByBrandQuery } from '@/sanity/lib/queries'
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

interface Brand {
  _id: string
  name: string
  slug: { current: string }
  logo?: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
  website?: string
}

export const revalidate = 60

const getBrand = cache(async (slug: string) => {
  return client
    .fetch<Brand | null>(getBrandBySlugQuery, { slug })
    .catch(() => null)
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const brand = await getBrand(slug)

  if (!brand) {
    notFound()
  }

  const logoUrl = brand.logo
    ? getSanityImageUrl(brand.logo, { width: 1200, fit: 'max', quality: 90 })
    : undefined

  return buildPageMetadata({
    title: `${brand.name} Home Appliances`,
    description:
      brand.description ||
      `Explore authentic ${brand.name} refrigerators, smart TVs, and washing machines at ThreadHome with free insured delivery across India and a 2-year warranty.`,
    canonical: `/brands/${encodeURIComponent(slug)}`,
    keywords: [
      brand.name,
      `${brand.name} appliances India`,
      `${brand.name} price India`,
      ...CORE_KEYWORDS,
    ],
    ...(logoUrl ? { image: logoUrl } : {}),
  })
}

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const siteUrl = getSiteUrl()

  const [brand, products] = await Promise.all([
    getBrand(slug),
    client.fetch<Product[]>(getProductsByBrandQuery, { slug }).catch(() => []),
  ])

  if (!brand) {
    notFound()
  }

  const brandPath = `/brands/${encodeURIComponent(slug)}`
  const description =
    brand.description ||
    `Explore authentic ${brand.name} home appliances and consumer electronics at ThreadHome India.`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildCollectionPageSchema({
        siteUrl,
        name: `${brand.name} Home Appliances — ThreadHome`,
        description,
        path: brandPath,
        items: products
          .filter((p) => p?.slug?.current)
          .map((p) => ({
            name: p.title,
            url: `/products/${encodeURIComponent(p.slug.current)}`,
          })),
      }),
      {
        '@type': 'Brand',
        name: brand.name,
        url: `${siteUrl}${brandPath}`,
        ...(brand.description ? { description: brand.description } : {}),
        ...(brand.website ? { sameAs: [brand.website] } : {}),
      },
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'Brands', path: '/brands' },
        { name: brand.name, path: brandPath },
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
            <Link href="/brands" className="hover:text-foreground transition-colors">Brands</Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground font-medium">{formatDisplayLabel(brand.name)}</span>
          </nav>
          <div className="md:hidden mb-5">
            <BackButtonLink
              href="/brands"
              label="Back to All Brands"
            />
          </div>

          {/* Minimal Editorial Brand Header */}
          <section className="mb-8 sm:mb-10 bg-white p-1 sm:p-7 lg:p-8">
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-0">
              <div className={brand.logo ? 'lg:col-span-8 lg:row-start-1 min-w-0' : 'col-span-2 lg:col-span-12 min-w-0'}>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h1 className="text-2xl sm:text-3xl md:text-[34px] font-medium leading-[1.18] tracking-[-0.02em] text-neutral-950">
                    {formatDisplayLabel(brand.name)}
                  </h1>
                  <span className="text-xs sm:text-sm font-normal text-neutral-400 tabular-nums">
                    ({products.length})
                  </span>
                </div>
              </div>

              {brand.logo && (
                <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 flex justify-end">
                  <div className="relative w-24 h-16 sm:w-28 sm:h-20 lg:w-full lg:max-w-[260px] lg:h-32 rounded-[10px] bg-[#fafaf9] border border-black/[0.05] shadow-[0_1px_2px_rgba(0,0,0,0.03)] p-2 sm:p-3 lg:p-5 overflow-hidden shrink-0">
                    <Image
                      src={getSanityImageUrl(brand.logo, { width: 400, fit: 'max', quality: 90 })}
                      alt={formatDisplayLabel(brand.name)}
                      fill
                      className="object-contain p-2 sm:p-2.5 lg:p-4 mix-blend-multiply"
                      sizes="(max-width: 639px) 96px, (max-width: 1023px) 112px, 260px"
                    />
                  </div>
                </div>
              )}

              {(brand.description || brand.website) && (
                <div className={brand.logo ? 'col-span-2 lg:col-span-8 lg:row-start-2 min-w-0' : 'col-span-2 lg:col-span-12 min-w-0'}>
                  {brand.description && (
                    <p className="lg:mt-3 text-xs sm:text-sm leading-[1.65] lg:leading-[1.7] tracking-[0.006em] text-neutral-600 max-w-2xl text-pretty">
                      {brand.description}
                    </p>
                  )}

                  {brand.website && (
                    <div className="mt-3 lg:mt-4">
                      <a
                        href={brand.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/link inline-flex items-center gap-1 text-xs font-medium text-neutral-900"
                      >
                        <span className="relative inline-flex overflow-hidden">
                          <span className="transition-transform duration-500 ease-out group-hover/link:-translate-y-full">
                            Official {formatDisplayLabel(brand.name)} Website
                          </span>
                          <span
                            className="transition-transform duration-500 ease-out absolute inset-0 translate-y-full group-hover/link:translate-y-0"
                            aria-hidden="true"
                          >
                            Official {formatDisplayLabel(brand.name)} Website
                          </span>
                        </span>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          className="transition-transform duration-500 ease-out group-hover/link:translate-x-0.5 group-hover/link:translate-y-0.5"
                          aria-hidden="true"
                        >
                          <path
                            d="M9 17.3497C9 17.3497 15.9383 17.8924 16.9154 16.9154C17.8924 15.9383 17.3496 9 17.3496 9M16.5 16.5L6.5 6.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Products Grid */}
          {products.length === 0 ? (
            <EmptyState
              icon={PackageIcon}
              titlePrimary="No products"
              titleMuted="yet"
              description="Products from this brand will appear here soon."
              action={{ label: 'Browse All Products', href: '/products' }}
            />
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-8">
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

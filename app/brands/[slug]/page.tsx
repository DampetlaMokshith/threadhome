import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, PackageIcon } from '@hugeicons/core-free-icons'
import { client } from '@/sanity/lib/client'
import { getBrandBySlugQuery, getProductsByBrandQuery } from '@/sanity/lib/queries'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import type { Product } from '@/types/product'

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

  return {
    title: `${brand.name} Appliances`,
    description:
      brand.description || `Explore authentic ${brand.name} home appliances and electronics at ThreadHome.`,
    alternates: {
      canonical: `/brands/${encodeURIComponent(slug)}`,
    },
  }
}

export default async function BrandDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const [brand, products] = await Promise.all([
    getBrand(slug),
    client.fetch<Product[]>(getProductsByBrandQuery, { slug }).catch(() => []),
  ])

  if (!brand) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-8">
            <Link href="/brands">
              <Button variant="ghost" className="mb-4 group">
                <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                Back to All Brands
              </Button>
            </Link>
          </div>

          {/* Brand Header */}
          <div className="mb-12 border-b border-gray-200 pb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              {/* Brand Logo */}
              {brand.logo && (
                <div className="relative w-24 h-24 md:w-32 md:h-32 bg-gray-50 border border-gray-200 rounded-[10px] overflow-hidden flex-shrink-0">
                  <Image
                    src={getSanityImageUrl(brand.logo, { width: 400, fit: 'max', quality: 90 })}
                    alt={brand.name}
                    fill
                    className="object-contain p-4"
                    sizes="128px"
                  />
                </div>
              )}

              {/* Brand Info */}
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                  <div className="flex items-center gap-4">
                    <h1 className="text-3xl md:text-4xl font-medium text-black">
                      {brand.name}
                    </h1>
                    <p className="text-gray-500">
                      {products.length} {products.length === 1 ? 'product' : 'products'} available
                    </p>
                  </div>
                  <Link href="/products">
                    <Button variant="outline" className="whitespace-nowrap">
                      View All Products
                    </Button>
                  </Link>
                </div>

                {brand.description && (
                  <p className="text-md text-gray-600 mb-4 max-w-3xl">
                    {brand.description}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Products Grid */}
          {products.length === 0 ? (
            <div className="text-center py-16">
              <HugeiconsIcon icon={PackageIcon} className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-medium text-gray-800 mb-2">
                No products yet
              </h2>
              <p className="text-gray-600 mb-6">
                Products from this brand will appear here soon
              </p>
              <Link href="/products">
                <Button variant="outline">
                  Browse All Products
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {products.map((product) => (
                <div key={product._id}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

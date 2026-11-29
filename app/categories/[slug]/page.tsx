import { cache } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon, PackageIcon } from '@hugeicons/core-free-icons'
import { client } from '@/sanity/lib/client'
import { getCategoryBySlugQuery, getProductsByCategoryQuery } from '@/sanity/lib/queries'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import type { Product } from '@/types/product'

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
  return {
    title: name,
    description:
      category.description || `Shop flagship ${name} home appliances at ThreadHome.`,
    alternates: {
      canonical: `/categories/${encodeURIComponent(slug)}`,
    },
  }
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const [category, products] = await Promise.all([
    getCategory(slug),
    client.fetch<Product[]>(getProductsByCategoryQuery, { slug }).catch(() => []),
  ])

  if (!category) {
    notFound()
  }

  const displayName = category.name.trim()

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-8">
            <Link href="/categories">
              <Button variant="ghost" className="mb-4 group">
                <HugeiconsIcon icon={ArrowLeft01Icon} className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                Back to All Categories
              </Button>
            </Link>
          </div>

          {/* Category Header */}
          <div className="mb-12 border-b border-gray-200 pb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              {/* Category Image */}
              {category.image && (
                <div className="relative w-full md:w-48 h-32 md:h-32 bg-gray-50 border border-gray-200 rounded-[10px] overflow-hidden flex-shrink-0">
                  <Image
                    src={getSanityImageUrl(category.image, { width: 400, height: 300, fit: 'crop', quality: 85 })}
                    alt={displayName}
                    fill
                    className="object-cover"
                    sizes="192px"
                  />
                </div>
              )}

              {/* Category Info */}
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
                  <h1 className="text-3xl md:text-4xl font-medium text-black capitalize">
                    {displayName}
                  </h1>
                  <Link href="/products">
                    <Button variant="outline" className="whitespace-nowrap">
                      View All Products
                    </Button>
                  </Link>
                </div>
                {category.description && (
                  <p className="text-lg text-gray-600 mb-4 max-w-3xl">
                    {category.description}
                  </p>
                )}
                <p className="text-gray-500">
                  {products.length} {products.length === 1 ? 'product' : 'products'} available
                </p>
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
                Products in this category will appear here soon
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

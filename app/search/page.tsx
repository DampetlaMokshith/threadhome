import type { Metadata } from 'next'
import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { PackageIcon, Search01Icon } from '@hugeicons/core-free-icons'
import { client } from '@/sanity/lib/client'
import { getAllProductsQuery, searchProductsQuery } from '@/sanity/lib/queries'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { TextMorph } from '@/components/ui/text-morph'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import type { Product } from '@/types/product'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}): Promise<Metadata> {
  const { q } = await searchParams
  const query = (q || '').trim()

  return {
    title: query ? `Search: ${query}` : 'Search Products',
    description: query
      ? `Search results for "${query}" across ThreadHome home appliances.`
      : 'Search home appliances, smart TVs, refrigerators, and washing machines at ThreadHome.',
    robots: {
      index: false,
      follow: true,
    },
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const query = (q || '').trim()

  const products = query
    ? await client
        .fetch<Product[]>(searchProductsQuery, { searchPattern: `*${query}*` })
        .catch(() => [])
    : await client
        .fetch<Product[]>(getAllProductsQuery)
        .then((all) => all.slice(0, 12))
        .catch(() => [])

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12">
        <div className="mb-8">
          <h1 className="type-h2 text-foreground mb-4">
            {query ? `Results for "${query}"` : 'Search Appliances'}
          </h1>

          <form
            action="/search"
            method="GET"
            className="flex items-center gap-2 max-w-xl"
          >
            <div className="flex-1 flex items-center gap-2.5 h-11 px-4 rounded-full border border-neutral-300 focus-within:border-black bg-white">
              <HugeiconsIcon icon={Search01Icon} size={18} className="text-neutral-400 shrink-0" />
              <input
                type="search"
                name="q"
                defaultValue={query}
                placeholder="Search refrigerators, 4K TVs, washing machines..."
                aria-label="Search products"
                className="w-full bg-transparent text-base sm:text-sm text-neutral-900 placeholder:text-neutral-400 outline-none"
              />
            </div>
            <Button type="submit" className="h-11 px-6 rounded-full">
              Search
            </Button>
          </form>

          {query && (
            <p className="type-small-body text-gray-500 mt-3 tabular-nums">
              <TextMorph>{products.length}</TextMorph> {products.length === 1 ? 'result' : 'results'} found
            </p>
          )}
        </div>

        {products.length === 0 ? (
          <EmptyState
            icon={Search01Icon}
            titlePrimary="No matching products"
            titleMuted="found"
            description="Try a different keyword or browse all appliances."
            action={{ label: 'Browse All Products', href: '/products' }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {products.map((product) => (
              <div key={product._id}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

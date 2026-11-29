import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import { getAllProductsQuery } from '@/sanity/lib/queries'
import { ProductsClient } from '@/components/products/products-client'
import type { Product } from '@/types/product'

export const revalidate = 60

export const metadata: Metadata = {
  title: 'All Products',
  description:
    'Browse the complete catalog of home appliances, smart TVs, refrigerators, and washing machines at ThreadHome.',
  alternates: {
    canonical: '/products',
  },
}

export default async function ProductsPage() {
  const products = await client
    .fetch<Product[]>(getAllProductsQuery)
    .catch(() => [])

  return <ProductsClient initialProducts={products || []} />
}

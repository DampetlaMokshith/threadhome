'use client'

import { useState, useEffect } from 'react'
import { getAllProductsQuery } from '@/sanity/lib/queries'
import { fetchSanity } from '@/sanity/lib/fetch'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import ProductCardSkeleton from '@/components/product/product-card-skeleton'
import { Product } from '@/types/product'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type SortOption = 'default' | 'newest' | 'price-low' | 'price-high' | 'rating'

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [sortedProducts, setSortedProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortOption>('default')

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await fetchSanity<Product[]>(getAllProductsQuery)
        setProducts(data || [])
        setSortedProducts(data || [])
      } catch (error) {
        console.error('Error fetching products:', error)
        setProducts([])
        setSortedProducts([])
      } finally {
        setIsLoading(false)
      }
    }

    fetchProducts()
  }, [])

  useEffect(() => {
    const sorted = [...products]

    switch (sortBy) {
      case 'newest':
        sorted.sort((a, b) => {
          const idA = parseInt(a._id) || 0
          const idB = parseInt(b._id) || 0
          return idB - idA
        })
        break
      case 'price-low':
        sorted.sort((a, b) => {
          const priceA = a.shopifyProduct?.store?.priceRange?.minVariantPrice || 0
          const priceB = b.shopifyProduct?.store?.priceRange?.minVariantPrice || 0
          return priceA - priceB
        })
        break
      case 'price-high':
        sorted.sort((a, b) => {
          const priceA = a.shopifyProduct?.store?.priceRange?.minVariantPrice || 0
          const priceB = b.shopifyProduct?.store?.priceRange?.minVariantPrice || 0
          return priceB - priceA
        })
        break
      case 'rating':
        sorted.sort((a, b) => {
          const ratingA = a.averageRating || 0
          const ratingB = b.averageRating || 0
          return ratingB - ratingA
        })
        break
      default:
        sorted.sort((a, b) => {
          if (a.isFeatured && !b.isFeatured) return -1
          if (!a.isFeatured && b.isFeatured) return 1
          return 0
        })
    }

    setSortedProducts(sorted)
  }, [sortBy, products])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
            {[...Array(8)].map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </main>
      </div>
    )
  }

  if (sortedProducts.length === 0) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12">
          <div className="text-center py-20">
            <div className="max-w-md mx-auto">
              <div className="text-6xl mb-4">📦</div>
              <h2 className="type-title text-foreground mb-2">
                No Products Yet
              </h2>
              <p className="type-body text-gray-600">
                Products will appear here once they are added to your catalog.
              </p>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12">
        {/* Page Header with Sorting */}
        <div className="mb-8 sm:mb-12">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <h1 className="type-h2 text-foreground">
              All Products
            </h1>
            <div className="flex items-center gap-4">
              <p className="type-small-body text-gray-500 whitespace-nowrap">
                {sortedProducts.length} {sortedProducts.length === 1 ? 'product' : 'products'}
              </p>
              <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Default Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default Order</SelectItem>
                  <SelectItem value="newest">Newest First</SelectItem>
                  <SelectItem value="price-low">Price: Low to High</SelectItem>
                  <SelectItem value="price-high">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {sortedProducts.map((product: Product) => (
            <div key={product._id} className="transition-opacity duration-200">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}

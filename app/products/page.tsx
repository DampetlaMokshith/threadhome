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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronDownIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { TextMorph } from '@/components/ui/text-morph'

type SortOption = 'default' | 'newest' | 'price-low' | 'price-high' | 'rating'

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Default Order' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
]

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
        <div className="mb-6 sm:mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-2 sm:mb-3">
            <h1 className="type-h2 text-foreground">
              All Products
            </h1>
            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4">
              <p className="type-small-body text-gray-500 whitespace-nowrap">
                <TextMorph>{sortedProducts.length}</TextMorph> {sortedProducts.length === 1 ? 'product' : 'products'}
              </p>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex h-9 w-[150px] sm:w-[180px] items-center justify-between gap-2 rounded-[10px] border border-input bg-background px-3 py-2 text-start text-xs sm:text-sm font-normal text-foreground shadow-xs hover:bg-neutral-50 focus:border-black focus:outline-none transition-all cursor-pointer select-none"
                    aria-label="Sort products"
                  >
                    <span className="truncate">
                      <TextMorph>{sortOptions.find((opt) => opt.value === sortBy)?.label || 'Default Order'}</TextMorph>
                    </span>
                    <HugeiconsIcon icon={ChevronDownIcon} size={15} className="text-muted-foreground shrink-0" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[150px] sm:w-[180px] font-switzer rounded-[10px] p-1.5 shadow-xl border border-black/[0.06] bg-white z-50">
                  {sortOptions.map((option) => {
                    const isSelected = sortBy === option.value
                    return (
                      <DropdownMenuItem
                        key={option.value}
                        onClick={() => setSortBy(option.value)}
                        className={`flex items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-xs sm:text-sm font-normal cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-neutral-100 font-medium text-black'
                            : 'hover:bg-neutral-50 text-neutral-700'
                        }`}
                      >
                        <span className="w-3.5 flex items-center justify-center shrink-0">
                          {isSelected && (
                            <HugeiconsIcon icon={Tick02Icon} size={13} className="text-black" />
                          )}
                        </span>
                        <span className="truncate">{option.label}</span>
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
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

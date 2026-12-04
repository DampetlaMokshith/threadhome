'use client'

import { useMemo, useState } from 'react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import { Product } from '@/types/product'
import {
  VibrantDropdown,
  VibrantDropdownItem,
} from '@/components/ui/vibrant-dropdown'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronDownIcon, PackageIcon } from '@hugeicons/core-free-icons'
import { TextMorph } from '@/components/ui/text-morph'

type SortOption = 'default' | 'newest' | 'price-low' | 'price-high' | 'rating'

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'default', label: 'Default Order' },
  { value: 'newest', label: 'Newest First' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
]

export function ProductsClient({ initialProducts }: { initialProducts: Product[] }) {
  const [sortBy, setSortBy] = useState<SortOption>('default')
  const [sortOpen, setSortOpen] = useState(false)

  const sortedProducts = useMemo(() => {
    const sorted = [...initialProducts]

    switch (sortBy) {
      case 'newest':
        sorted.sort((a, b) => {
          const dateA = Date.parse(a.publishedAt || a._createdAt || '') || 0
          const dateB = Date.parse(b.publishedAt || b._createdAt || '') || 0
          return dateB - dateA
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

    return sorted
  }, [sortBy, initialProducts])

  if (sortedProducts.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12 w-full">
          <h1 className="type-h2 text-foreground mb-6">All Products</h1>
          <div className="text-center py-20">
            <div className="max-w-md mx-auto">
              <HugeiconsIcon icon={PackageIcon} className="mx-auto h-16 w-16 text-gray-300 mb-4" />
              <h2 className="type-title text-foreground mb-2">
                No Products Yet
              </h2>
              <p className="type-body text-gray-600">
                Products will appear here once they are added to your catalog.
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-12">
        {/* Page Header with Sorting */}
        <div className="mb-5 sm:mb-10">
          <div className="flex flex-row items-center justify-between gap-3 sm:gap-4 mb-2 sm:mb-3">
            <h1 className="type-h2 text-[22px] leading-[1.2] tracking-[-0.02em] sm:text-[36px] sm:leading-[1.25] sm:tracking-[-0.9px] text-foreground min-w-0 truncate">
              All Products
            </h1>
            <div className="flex items-center justify-end shrink-0">
              <VibrantDropdown
                isOpen={sortOpen}
                onOpenChange={setSortOpen}
                width={180}
                align="end"
                buttonWidth={180}
                buttonHeight={36}
                buttonRadius={12}
                panelRadius={12}
                gap={6}
                layerZIndex={30}
                closeOnScroll={true}
                trigger={
                  <span
                    className="flex h-9 w-[180px] items-center justify-between gap-2 rounded-[12px] border border-black/[0.06] sm:border-input bg-white sm:bg-background px-3 py-2 text-start text-xs sm:text-sm font-normal text-foreground shadow-xs hover:bg-neutral-50 transition-all cursor-pointer select-none"
                    aria-label="Sort products"
                  >
                    <span className="truncate">
                      <TextMorph>{sortOptions.find((opt) => opt.value === sortBy)?.label || 'Default Order'}</TextMorph>
                    </span>
                    <HugeiconsIcon
                      icon={ChevronDownIcon}
                      size={15}
                      className={`text-muted-foreground shrink-0 transition-transform duration-200 ${sortOpen ? 'rotate-180' : ''}`}
                    />
                  </span>
                }
              >
                {sortOptions.map((option) => {
                  const isSelected = sortBy === option.value
                  return (
                    <VibrantDropdownItem
                      key={option.value}
                      active={isSelected}
                      fontWeight="normal"
                      onClick={() => {
                        setSortBy(option.value)
                        setSortOpen(false)
                      }}
                    >
                      {option.label}
                    </VibrantDropdownItem>
                  )
                })}
              </VibrantDropdown>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {sortedProducts.map((product: Product, index: number) => (
            <div key={product._id} className="transition-opacity duration-200">
              <ProductCard product={product} priority={index < 4} />
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}

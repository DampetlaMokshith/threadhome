'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { SearchIcon, Package } from 'lucide-react'
import { fetchSanity } from '@/sanity/lib/fetch'
import { Badge } from '@/components/ui/badge'

interface SearchProduct {
  _id: string
  title: string
  slug: { current: string }
  shortDescription?: string
  brand?: { name: string }
  category?: { name: string }
  shopifyProduct?: {
    store: {
      previewImageUrl: string
      priceRange: {
        minVariantPrice: number
      }
    }
  }
}

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const router = useRouter()

  const searchProducts = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    setIsSearching(true)
    try {
      const searchQuerySanity = `
        *[_type == "productContent" && isActive == true && (
          title match "*${query}*" ||
          shortDescription match "*${query}*" ||
          brand->name match "*${query}*" ||
          category->name match "*${query}*"
        )] | order(isFeatured desc, publishedAt desc) [0...10] {
          _id,
          "title": coalesce(customTitle, shopifyProduct->store.title),
          slug,
          shortDescription,
          brand->{
            _id,
            name
          },
          category->{
            _id,
            name
          },
          shopifyProduct->{
            store {
              previewImageUrl,
              priceRange {
                minVariantPrice
              }
            }
          }
        }
      `
      
      const results = await fetchSanity<SearchProduct[]>(searchQuerySanity)
      setSearchResults(results)
    } catch (error) {
      console.error('Search error:', error)
      setSearchResults([])
    } finally {
      setIsSearching(false)
    }
  }, [])

  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      searchProducts(searchQuery)
    }, 300)

    return () => clearTimeout(debounceTimer)
  }, [searchQuery, searchProducts])

  const handleProductClick = (slug: string) => {
    onOpenChange(false)
    setSearchQuery('')
    setSearchResults([])
    router.push(`/products/${slug}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden">
        <DialogTitle className="sr-only">Search Products</DialogTitle>
        <DialogDescription className="sr-only">
          Search for products, brands, and categories in our store
        </DialogDescription>
        {/* Search Input */}
        <div className="flex items-center gap-3 p-4 border-b border-gray-200">
          <SearchIcon className="h-5 w-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Search products, brands, categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-base"
            autoFocus
          />
          {isSearching && (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-black"></div>
          )}
        </div>

        {/* Search Results */}
        <div className="max-h-[60vh] overflow-y-auto">
          {searchQuery.trim() === '' ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <SearchIcon className="h-12 w-12 mb-4 text-gray-300" />
              <p className="text-sm">Start typing to search products</p>
            </div>
          ) : searchResults.length === 0 && !isSearching ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Package className="h-12 w-12 mb-4 text-gray-300" />
              <p className="text-sm">No products found</p>
              <p className="text-xs mt-1">Try searching with different keywords</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {searchResults.map((product) => (
                <button
                  key={product._id}
                  onClick={() => handleProductClick(product.slug.current)}
                  className="w-full flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors text-left"
                >
                  {/* Product Image */}
                  <div className="relative w-16 h-16 bg-gray-100 rounded flex-shrink-0 overflow-hidden">
                    {product.shopifyProduct?.store.previewImageUrl ? (
                      <Image
                        src={product.shopifyProduct.store.previewImageUrl}
                        alt={product.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="h-6 w-6 text-gray-300" />
                      </div>
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm text-black line-clamp-1 mb-1">
                      {product.title}
                    </h3>
                    <div className="flex items-center gap-2 flex-wrap">
                      {product.brand && (
                        <Badge variant="outline" className="text-xs">
                          {product.brand.name}
                        </Badge>
                      )}
                      {product.category && (
                        <Badge variant="secondary" className="text-xs">
                          {product.category.name}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Price */}
                  {product.shopifyProduct?.store.priceRange.minVariantPrice && (
                    <div className="text-sm font-semibold text-black">
                      ₹{product.shopifyProduct.store.priceRange.minVariantPrice.toLocaleString()}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer Hint */}
        <div className="border-t border-gray-200 p-3 bg-gray-50">
          <p className="text-xs text-gray-500 text-center">
            Press <kbd className="px-2 py-1 bg-white border border-gray-300 rounded text-xs">ESC</kbd> to close
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

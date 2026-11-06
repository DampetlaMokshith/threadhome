'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChevronRightIcon, PackageIcon } from '@hugeicons/core-free-icons'
import { getAllBrandsQuery } from '@/sanity/lib/queries'
import { fetchSanity } from '@/sanity/lib/fetch'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'

interface Brand {
  _id: string
  name: string
  slug: { current: string }
  logo: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
  isFeatured?: boolean
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const data = await fetchSanity<Brand[]>(getAllBrandsQuery)
        setBrands(data || [])
      } catch (error) {
        console.error('Error fetching brands:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchBrands()
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-10 bg-gray-200 rounded-[10px] w-48 mb-4"></div>
              <div className="h-6 bg-gray-200 rounded-[10px] w-96 mb-12"></div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-48 bg-gray-200 rounded-[10px]"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-12">
            <h1 className="type-h2 text-foreground mb-4">
              Shop by Brand
            </h1>
            <p className="type-body text-gray-600">
              Explore products from your favorite brands
            </p>
          </div>

          {/* Brands Grid */}
          {brands.length === 0 ? (
            <div className="text-center py-16">
              <HugeiconsIcon icon={PackageIcon} className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="type-title text-foreground mb-2">
                No brands found
              </h2>
              <p className="text-gray-600">
                Please check back later for brand updates
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {brands.map((brand) => (
                <div key={brand._id}>
                  <Link href={`/brands/${brand.slug.current}`}>
                    <div className="group relative bg-white border border-gray-200 rounded-[10px] overflow-hidden hover:shadow-md transition-all duration-300 h-full">
                      {/* Brand Logo */}
                      <div className="aspect-square relative bg-gray-50 flex items-center justify-center p-8">
                        {brand.logo ? (
                          <div className="relative w-full h-full">
                            <Image
                              src={getSanityImageUrl(brand.logo, { width: 400, height: 400, fit: 'max', quality: 85 })}
                              alt={brand.name}
                              fill
                              className="object-contain group-hover:scale-110 transition-transform duration-300"
                              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                              loading="lazy"
                            />
                          </div>
                        ) : (
                          <HugeiconsIcon icon={PackageIcon} className="h-16 w-16 text-gray-300" />
                        )}
                      </div>

                      {/* Brand Info */}
                      <div className="p-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="type-large-body text-foreground group-hover:text-gray-700 transition-colors">
                            {brand.name}
                          </h3>
                          <HugeiconsIcon icon={ChevronRightIcon} className="h-5 w-5 text-gray-400 group-hover:text-black group-hover:translate-x-1 transition-all" />
                        </div>
                        {brand.description && (
                          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                            {brand.description}
                          </p>
                        )}
                      </div>

                      {/* Featured Badge */}
                      {brand.isFeatured && (
                        <div className="absolute top-3 left-3">
                          <span className="bg-black text-white text-xs font-medium px-2.5 py-1 rounded-md">
                            Featured
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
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

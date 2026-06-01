'use client'

import { useEffect, useState } from 'react'
import { use } from 'react'
import { motion } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import ProductCard from '@/components/product/product-card'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { fetchSanity } from '@/sanity/lib/fetch'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import { Product } from '@/types/product'

const getBrandQuery = (slug: string) => `
  *[_type == "brand" && slug.current == "${slug}"][0] {
    _id,
    name,
    slug,
    logo,
    description,
    website
  }
`

const getProductsByBrandQuery = (slug: string) => `
  *[_type == "productContent" && brand->slug.current == "${slug}" && isActive == true] | order(publishedAt desc) {
    _id,
    "title": coalesce(customTitle, shopifyProduct->store.title),
    slug,
    shortDescription,
    brand->{
      _id,
      name,
      slug,
      logo
    },
    category->{
      _id,
      name,
      slug
    },
    tags,
    isFeatured,
    isNewArrival,
    averageRating,
    totalReviews,
    shopifyProduct->{
      _id,
      store {
        id,
        gid,
        title,
        status,
        vendor,
        previewImageUrl,
        priceRange {
          minVariantPrice,
          maxVariantPrice
        },
        variants[0...1]->{
          store {
            id,
            gid,
            price,
            compareAtPrice,
            inventory {
              isAvailable
            }
          }
        }
      }
    }
  }
`

interface Brand {
  _id: string
  name: string
  slug: { current: string }
  logo: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
  website?: string
}

export default function BrandDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params)
  const [brand, setBrand] = useState<Brand | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchBrandAndProducts = async () => {
      try {
        const [brandData, productsData] = await Promise.all([
          fetchSanity<Brand | null>(getBrandQuery(resolvedParams.slug)),
          fetchSanity<Product[]>(getProductsByBrandQuery(resolvedParams.slug))
        ])
        
        setBrand(brandData)
        setProducts(productsData)
      } catch (error) {
        console.error('Error fetching brand data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchBrandAndProducts()
  }, [resolvedParams.slug])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-10 bg-gray-200 w-48 mb-8"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-96 bg-gray-200 "></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!brand) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center py-16">
              <Package className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Brand not found
              </h2>
              <Link href="/brands">
                <Button variant="outline" className="mt-6">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Brands
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-[140px] pb-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back Button */}
          <div className="mb-8">
            <Link href="/brands">
              <Button variant="ghost" className="mb-4 group">
                <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                Back to All Brands
              </Button>
            </Link>
          </div>

          {/* Brand Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-12 border-b border-gray-200 pb-8"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              {/* Brand Logo */}
              {brand.logo && (
                <div className="relative w-24 h-24 md:w-32 md:h-32 bg-gray-50 border border-gray-200 overflow-hidden flex-shrink-0">
                  <Image
                    src={getSanityImageUrl(brand.logo, { width: 200, height: 200, fit: 'max', quality: 85 })}
                    alt={brand.name}
                    fill
                    className="object-contain p-4"
                    unoptimized
                  />
                </div>
              )}
              

              {/* Brand Info */}
              <div className="flex-1">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <div className="flex items-center gap-4">
                    <h1 className="text-3xl md:text-4xl font-bold text-black">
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
                  <p className="text-md text-gray-600 mb-4 max-w-auto">
                    {brand.description}
                  </p>
                )}
                
              </div>
            </div>
          </motion.div>

          {/* Products Grid */}
          {products.length === 0 ? (
            <div className="text-center py-16">
              <Package className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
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
              {products.map((product, index) => (
                <motion.div
                  key={product._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.main>
      <Footer />
    </div>
  )
}

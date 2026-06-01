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

const getCategoryQuery = (slug: string) => `
  *[_type == "category" && slug.current == "${slug}"][0] {
    _id,
    name,
    slug,
    image,
    description
  }
`

const getProductsByCategoryQuery = (slug: string) => `
  *[_type == "productContent" && category->slug.current == "${slug}" && isActive == true] | order(publishedAt desc) {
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

interface Category {
  _id: string
  name: string
  slug: { current: string }
  image: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
}

export default function CategoryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = use(params)
  const [category, setCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchCategoryAndProducts = async () => {
      try {
        const [categoryData, productsData] = await Promise.all([
          fetchSanity<Category | null>(getCategoryQuery(resolvedParams.slug)),
          fetchSanity<Product[]>(getProductsByCategoryQuery(resolvedParams.slug))
        ])
        
        setCategory(categoryData)
        setProducts(productsData)
      } catch (error) {
        console.error('Error fetching category data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchCategoryAndProducts()
  }, [resolvedParams.slug])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-10 bg-gray-200  w-48 mb-8"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-96 bg-gray-200"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!category) {
    return (
      <div className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-[140px] pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center py-16">
              <Package className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                Category not found
              </h2>
              <Link href="/categories">
                <Button variant="outline" className="mt-6">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Categories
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
            <Link href="/categories">
              <Button variant="ghost" className="mb-4 group">
                <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                Back to All Categories
              </Button>
            </Link>
          </div>

          {/* Category Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-12 border-b border-gray-200 pb-8"
          >
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              {/* Category Image */}
              {category.image && (
                <div className="relative w-full md:w-48 h-32 md:h-32 bg-gray-50 border border-gray-200 overflow-hidden flex-shrink-0">
                  <Image
                    src={getSanityImageUrl(category.image, { width: 400, height: 300, fit: 'crop', quality: 85 })}
                    alt={category.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
              )}

              {/* Category Info */}
              <div className="flex-1">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <h1 className="text-3xl md:text-4xl font-bold text-black">
                    {category.name}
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
          </motion.div>

          {/* Products Grid */}
          {products.length === 0 ? (
            <div className="text-center py-16">
              <Package className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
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

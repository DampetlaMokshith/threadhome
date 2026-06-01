'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight, Package } from 'lucide-react'
import { getAllCategoriesQuery } from '@/sanity/lib/queries'
import { fetchSanity } from '@/sanity/lib/fetch'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'

interface Category {
  _id: string
  name: string
  slug: { current: string }
  image: {
    _type: 'image'
    asset: { _ref: string }
  }
  description?: string
  displayOrder?: number
  isFeatured?: boolean
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await fetchSanity<Category[]>(getAllCategoriesQuery)
        setCategories(data)
      } catch (error) {
        console.error('Error fetching categories:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchCategories()
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white pt-[140px]">
        <Navbar />
        <div className="pt-8 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-10 bg-gray-200 w-48 mb-4"></div>
              <div className="h-6 bg-gray-200  w-96 mb-12"></div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="h-64 bg-gray-200"></div>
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
      
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="pt-[140px] pb-12"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-12">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="text-4xl md:text-4xl font-bold text-black mb-4"
            >
              Shop by Category
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="text-md text-gray-600"
            >
              Browse products by category to find exactly what you need
            </motion.p>
          </div>

          {/* Categories Grid */}
          {categories.length === 0 ? (
            <div className="text-center py-16">
              <Package className="mx-auto h-24 w-24 text-gray-300 mb-6" />
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                No categories found
              </h2>
              <p className="text-gray-600">
                Please check back later for category updates
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {categories.map((category, index) => (
                <motion.div
                  key={category._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <Link href={`/categories/${category.slug.current}`}>
                    <div className="group relative bg-white border border-gray-200 overflow-hidden hover:shadow-md transition-all duration-300 h-full">
                      {/* Category Image */}
                      <div className="aspect-[4/3] relative bg-gray-50 overflow-hidden">
                        {category.image ? (
                          <div className="relative w-full h-full">
                            <Image
                              src={getSanityImageUrl(category.image, { width: 600, height: 450, fit: 'crop', quality: 85 })}
                              alt={category.name}
                              fill
                              className="object-cover group-hover:scale-110 transition-transform duration-300"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="h-16 w-16 text-gray-300" />
                          </div>
                        )}
                        {/* Overlay */}
                        <div className="absolute inset-0  group-hover:opacity-100 transition-opacity duration-300" />
                      </div>

                      {/* Category Info */}
                      <div className="p-4 border-t border-gray-200">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-black text-lg group-hover:text-gray-700 transition-colors">
                            {category.name}
                          </h3>
                          <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-black group-hover:translate-x-1 transition-all" />
                        </div>
                        {category.description && (
                          <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                            {category.description}
                          </p>
                        )}
                      </div>

                      {/* Featured Badge */}
                      {category.isFeatured && (
                        <div className="absolute top-3 left-3">
                          <span className="bg-black text-white text-xs font-semibold px-2 py-1">
                            Featured
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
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

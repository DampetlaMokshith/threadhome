'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

interface ProductBreadcrumbProps {
  productTitle: string
  categoryName?: string
  categorySlug?: string
  brandName?: string
  brandSlug?: string
}

export function ProductBreadcrumb({
  productTitle,
  categoryName,
  categorySlug,
  brandName,
  brandSlug,
}: ProductBreadcrumbProps) {
  const [referrer, setReferrer] = useState<string | null>(null)

  useEffect(() => {
    // Try to get referrer from sessionStorage (set by navigation)
    const storedReferrer = sessionStorage.getItem('product-referrer')
    if (storedReferrer) {
      // Use setTimeout to avoid cascading renders
      setTimeout(() => {
        setReferrer(storedReferrer)
        // Clear it after reading
        sessionStorage.removeItem('product-referrer')
      }, 0)
    }
  }, [])

  // Determine breadcrumb path based on referrer or fallback to category/brand
  const getBreadcrumbPath = () => {
    // If user came from categories page
    if (referrer?.includes('/categories/') && categoryName && categorySlug) {
      return (
        <>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/categories">Categories</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/categories/${categorySlug}`}>{categoryName}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </>
      )
    }

    // If user came from brands page
    if (referrer?.includes('/brands/') && brandName && brandSlug) {
      return (
        <>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/brands">Brands</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/brands/${brandSlug}`}>{brandName}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </>
      )
    }

    // Default: show Products path
    return (
      <BreadcrumbItem>
        <BreadcrumbLink asChild>
          <Link href="/products">Products</Link>
        </BreadcrumbLink>
      </BreadcrumbItem>
    )
  }

  return (
    <div className="hidden sm:block">
      <Breadcrumb className="-mt-8 sm:-mt-12 mb-4">
        <BreadcrumbList className="type-small-body-14 flex-wrap">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/">Home</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {getBreadcrumbPath()}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="line-clamp-1 max-w-[120px] sm:max-w-[300px]">
              {productTitle}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  )
}

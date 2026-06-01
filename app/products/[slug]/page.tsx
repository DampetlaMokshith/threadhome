import { notFound } from 'next/navigation'
import { client } from '@/sanity/lib/client'
import { getProductBySlugQuery, getProductReviewsQuery } from '@/sanity/lib/queries'
import { getProductMediaByHandle } from '@/lib/shopify-storefront'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { ProductImageCarousel } from '@/components/product/product-image-carousel'
import { ProductSections } from '@/components/product/product-sections'
import { ProductActions } from '@/components/product/product-actions'
import { StickyHeader } from '@/components/product/sticky-header'
import { ProductBreadcrumb } from '@/components/product/product-breadcrumb'

export const revalidate = 60 // Revalidate every 60 seconds

interface ProductImage {
  id: string
  url: string
  altText: string | null
  width: number
  height: number
}

interface ProductPageProps {
  params: Promise<{
    slug: string
  }>
}

// Get product data from Sanity
// NOTE: Images are NOT fetched here - they come from Shopify Storefront API
// This query gets: title, description, features, specs, FAQs, pricing, etc.
async function getProductData(slug: string) {
  try {
    const product = await client.fetch(getProductBySlugQuery(slug))
    return product
  } catch (error) {
    console.error('Error fetching product:', error);
    return null
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  // Await params in Next.js 15+
  const { slug } = await params

  // ==========================================
  // DATA FETCHING STRATEGY
  // ==========================================
  // 1. Product Content (from Sanity):
  //    - Title, description, features, specs, FAQs
  //    - Brand, category, tags, ratings
  //    - Warranty, delivery, support info
  //    - Shopify product reference (for handle & pricing)
  //
  // 2. Product Images (from Shopify Storefront API):
  //    - Fetched directly using the product handle
  //    - High-quality media from Shopify CDN
  //    - Supports multiple images for carousel
  // ==========================================

  // Fetch product data from Sanity (everything except images)
  const product = await getProductData(slug)

  if (!product) {
    notFound()
  }

  // Get Shopify handle for fetching media from Shopify Storefront API
  // Sanity Connect stores the handle in store.slug.current
  const shopifyHandle = 
    product.shopifyProduct?.store?.slug?.current || 
    product.slug?.current

  // Fetch product media from Shopify Storefront API
  let images: ProductImage[] = []

  if (shopifyHandle) {
    try {
      const productMedia = await getProductMediaByHandle(shopifyHandle)
      
      if (productMedia) {
        // Get media items from nodes
        const mediaItems = productMedia.media?.nodes ?? []
        
        // Filter for MediaImage items and extract images
        const imageItems = mediaItems
          .filter((m) => m.__typename === 'MediaImage' && m.image)
          .map((m) => m.image!)
        
        // Convert to ProductImage format
        images = imageItems.map((img, index) => ({
          id: `${index}`,
          url: img.url,
          altText: img.altText ?? product.title,
          width: img.width,
          height: img.height,
        }))
      }
    } catch {
      // Error fetching media, will use placeholder below
    }
  }

  // If no images found, use a placeholder so the carousel doesn't break
  if (images.length === 0) {
    images = [{
      id: 'placeholder',
      url: 'https://placehold.co/800x800/gray/white?text=No+Image',
      altText: product.title,
      width: 800,
      height: 800,
    }]
  }

  // Get pricing info
  const firstVariant = product.shopifyProduct?.store?.variants?.[0]?.store
  const price = firstVariant?.price || product.shopifyProduct?.store?.priceRange?.minVariantPrice || 0
  const compareAtPrice = firstVariant?.compareAtPrice || null
  const variantId = firstVariant?.gid || product.shopifyProduct?.store?.variants?.[0]?.store?.gid || ''

  // Parse tags from comma-separated string (Shopify format)
  const tags = product.shopifyProduct?.store?.tags 
    ? product.shopifyProduct.store.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
    : []

  // Fetch reviews for this product
  const reviews = await client.fetch(getProductReviewsQuery(product._id))
  
  // Calculate average rating and total reviews from fetched reviews
  const totalReviews = reviews.length
  const averageRating = totalReviews > 0 
    ? reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / totalReviews 
    : 0

  // Add reviews data to product
  const productWithReviews = {
    ...product,
    reviews: reviews.map((review: { comment: string; reviewImages: unknown[]; [key: string]: unknown }) => ({
      ...review,
      description: review.comment,
      images: review.reviewImages,
    })),
    averageRating,
    totalReviews,
  }

  // Construct full product URL for sharing
  const productUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/products/${slug}`

  return (
    <div className="min-h-screen pt-[102px] bg-white">
      <Navbar />
      
      {/* Sticky Header */}
      <StickyHeader 
        title={product.title} 
        price={price} 
        compareAtPrice={compareAtPrice}
        productId={product._id}
        productImage={images[0]?.url || ''}
        brand={product.brand?.name}
        variantId={variantId}
      />

      {/* Main content with proper padding to account for fixed navbar */}
      <main className="pt-14 pb-16 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <ProductBreadcrumb
            productTitle={product.title}
            categoryName={product.category?.name}
            categorySlug={product.category?.slug?.current}
            brandName={product.brand?.name}
            brandSlug={product.brand?.slug?.current}
          />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-12 mb-8 sm:mb-12">
            {/* Left Side - Product Images */}
            <div className="w-full">
              <ProductImageCarousel images={images} productTitle={product.title} />
            </div>

            {/* Right Side - Product Actions */}
            <div className="w-full">
              <ProductActions 
                productId={product._id}
                productTitle={product.title}
                productImage={images[0]?.url || ''}
                productUrl={productUrl}
                price={price}
                compareAtPrice={compareAtPrice}
                averageRating={averageRating}
                totalReviews={totalReviews}
                brand={product.brand}
                category={product.category}
                tags={tags}
                deliveryInfo={product.deliveryInfo}
                supportInfo={product.supportInfo}
                variantId={variantId}
                productHandle={shopifyHandle}
              />
            </div>
          </div>

          {/* Sticky Tabs and Content Sections */}
          <ProductSections 
            product={productWithReviews}
            productImage={images[0]?.url || ''}
          />
        </div>
      </main>
      <Footer />
    </div>
  )
}

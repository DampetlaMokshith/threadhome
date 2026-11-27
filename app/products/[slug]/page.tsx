import { notFound, permanentRedirect } from 'next/navigation'
import { client } from '@/sanity/lib/client'
import {
  getProductBySlugQuery,
  getProductReviewsQuery,
  getProductSlugByIdQuery,
} from '@/sanity/lib/queries'
import { getProductMediaByHandle } from '@/lib/shopify-storefront'
import { createClient as createSupabaseServerClient } from '@/lib/supabase/server'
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

interface ProductVariantStore {
  id?: number
  gid: string
  title: string
  sku?: string
  price: number
  compareAtPrice: number | null
  inventory?: {
    isAvailable?: boolean
  }
}

interface RawReview {
  _id: string
  _key?: string
  userName: string
  userEmail?: string
  rating: number
  title: string
  comment: string
  reviewImages?: Array<{
    asset?: { _ref: string }
    alt?: string
  }>
  isVerifiedPurchase?: boolean
  helpfulCount?: number
  reviewDate: string
}

// Get product data from Sanity using parameterized GROQ
async function getProductData(slug: string) {
  try {
    return await client.fetch(getProductBySlugQuery, { slug })
  } catch (error) {
    console.error('Error fetching product:', error)
    return null
  }
}

async function getCurrentUserEmail(): Promise<string | null> {
  try {
    const supabase = await createSupabaseServerClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user?.email?.toLowerCase() ?? null
  } catch {
    return null
  }
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params

  // Fetch base product data from Sanity
  const product = await getProductData(slug)

  if (!product) {
    // Support redirecting links keyed by document _id (e.g. legacy cart links) to canonical slug
    const idLookup = await client
      .fetch<{ slug?: string } | null>(getProductSlugByIdQuery, { id: slug })
      .catch(() => null)

    if (idLookup?.slug) {
      permanentRedirect(`/products/${idLookup.slug}`)
    }

    notFound()
  }

  // Get Shopify handle for fetching media from Shopify Storefront API
  const shopifyHandle = 
    product.shopifyProduct?.store?.slug?.current || 
    product.slug?.current

  // Parallel fetch: Shopify media, fresh Sanity reviews, and optional current user email
  const uncachedClient = client.withConfig({ useCdn: false })
  const [productMedia, reviewsData, currentUserEmail] = await Promise.all([
    shopifyHandle
      ? getProductMediaByHandle(shopifyHandle).catch(() => null)
      : Promise.resolve(null),
    uncachedClient
      .fetch<RawReview[]>(getProductReviewsQuery, { productId: product._id })
      .catch(() => []),
    getCurrentUserEmail(),
  ])

  let images: ProductImage[] = []

  if (productMedia) {
    const mediaItems = productMedia.media?.nodes ?? []
    const imageItems = mediaItems
      .filter((m) => m.__typename === 'MediaImage' && m.image)
      .map((m) => m.image!)

    images = imageItems.map((img, index) => ({
      id: `${index}`,
      url: img.url,
      altText: img.altText ?? product.title,
      width: img.width,
      height: img.height,
    }))
  }

  // If no images found, use placeholder
  if (images.length === 0) {
    images = [{
      id: 'placeholder',
      url: 'https://placehold.co/800x800/gray/white?text=No+Image',
      altText: product.title,
      width: 800,
      height: 800,
    }]
  }

  // Extract variants, defaulting to the first available variant if present
  const variants: ProductVariantStore[] = (
    product.shopifyProduct?.store?.variants ?? []
  )
    .map((v: { store?: ProductVariantStore }) => v?.store)
    .filter((v: ProductVariantStore | undefined): v is ProductVariantStore => Boolean(v?.gid))

  const defaultVariant =
    variants.find((v) => v.inventory?.isAvailable !== false) ?? variants[0]

  const price =
    defaultVariant?.price || product.shopifyProduct?.store?.priceRange?.minVariantPrice || 0
  const compareAtPrice = defaultVariant?.compareAtPrice || null
  const variantId = defaultVariant?.gid || ''
  const isAvailable = defaultVariant?.inventory?.isAvailable ?? true

  // Parse tags
  const tags = product.shopifyProduct?.store?.tags 
    ? product.shopifyProduct.store.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
    : []

  const reviews = Array.isArray(reviewsData) ? reviewsData : []
  const totalReviews = reviews.length
  const averageRating = totalReviews > 0 
    ? reviews.reduce((sum: number, r: RawReview) => sum + r.rating, 0) / totalReviews 
    : 0

  // Strip reviewer emails before passing props to Client Components; expose only boolean ownership & verified status
  const productWithReviews = {
    ...product,
    reviews: reviews.map((review) => {
      const { userEmail, ...publicReview } = review
      return {
        ...publicReview,
        _key: review._key || review._id,
        description: review.comment,
        images: review.reviewImages,
        verifiedPurchase: Boolean(review.isVerifiedPurchase),
        isOwner: Boolean(
          currentUserEmail &&
            userEmail &&
            userEmail.toLowerCase() === currentUserEmail
        ),
      }
    }),
    averageRating,
    totalReviews,
  }

  const productUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/products/${slug}`

  return (
    <div className="min-h-screen bg-white">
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
        isAvailable={isAvailable}
      />

      <main className="pt-1.5 sm:pt-2 pb-16 sm:pb-12">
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
                variants={variants}
                isAvailable={isAvailable}
                productHandle={shopifyHandle}
                specifications={product.specifications}
                features={product.features}
              />
            </div>
          </div>
        </div>

        {/* Sticky Tabs and Content Sections */}
        <ProductSections 
          product={productWithReviews}
          productImage={images[0]?.url || ''}
        />
      </main>
      <Footer />
    </div>
  )
}

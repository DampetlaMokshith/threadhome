import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { client } from '@/sanity/lib/client'
import {
  getProductBySlugQuery,
  getProductReviewsQuery,
  getProductSlugByIdQuery,
} from '@/sanity/lib/queries'
import { getProductMediaByHandle } from '@/lib/shopify-storefront'
import { createClient as createSupabaseServerClient } from '@/lib/supabase/server'
import { getAvatarsByEmails } from '@/lib/supabase/avatars'
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildPageMetadata,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { ProductImageCarousel } from '@/components/product/product-image-carousel'
import { ProductSections } from '@/components/product/product-sections'
import { ProductActions } from '@/components/product/product-actions'
import { StickyHeader } from '@/components/product/sticky-header'
import { ProductBreadcrumb } from '@/components/product/product-breadcrumb'
import { PriceRangeChart } from '@/components/product/price-range-chart'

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

// Get product data from Sanity using parameterized GROQ (deduplicated per request)
const getProductData = cache(async (slug: string) => {
  try {
    return await client.fetch(getProductBySlugQuery, { slug })
  } catch (error) {
    console.error('Error fetching product:', error)
    return null
  }
})

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductData(slug)

  if (!product) {
    const idLookup = await client
      .fetch<{ slug?: string } | null>(getProductSlugByIdQuery, { id: slug })
      .catch(() => null)

    if (idLookup?.slug) {
      permanentRedirect(`/products/${idLookup.slug}`)
    }

    notFound()
  }

  const title = product.seoTitle || product.title
  const description =
    product.seoDescription ||
    product.shortDescription ||
    `Shop ${product.title} at ThreadHome with free insured delivery across India and a 2-year warranty.`
  const previewImage = product.shopifyProduct?.store?.previewImageUrl
  const rawTags = product.shopifyProduct?.store?.tags
    ? product.shopifyProduct.store.tags
        .split(',')
        .map((t: string) => t.trim())
        .filter(Boolean)
    : []
  const productKeywords = Array.from(
    new Set(
      [
        product.title,
        product.brand?.name,
        product.category?.name?.trim(),
        'buy online India',
        'ThreadHome',
        ...rawTags,
      ].filter((kw): kw is string => Boolean(kw))
    )
  )

  return buildPageMetadata({
    title,
    description,
    canonical: `/products/${encodeURIComponent(slug)}`,
    keywords: productKeywords,
    ...(previewImage ? { image: previewImage } : {}),
  })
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
  const reviewerAvatars = await getAvatarsByEmails(reviews.map((r) => r.userEmail))

  // Strip reviewer emails before passing props to Client Components; expose only avatar URL, ownership & verified status
  const productWithReviews = {
    ...product,
    reviews: reviews.map((review) => {
      const { userEmail, ...publicReview } = review
      const normalizedEmail = userEmail?.trim().toLowerCase()
      return {
        ...publicReview,
        _key: review._key || review._id,
        description: review.comment,
        images: review.reviewImages,
        verifiedPurchase: Boolean(review.isVerifiedPurchase),
        userAvatar: normalizedEmail ? (reviewerAvatars.get(normalizedEmail) ?? null) : null,
        isOwner: Boolean(
          currentUserEmail &&
            normalizedEmail &&
            normalizedEmail === currentUserEmail
        ),
      }
    }),
    averageRating,
    totalReviews,
  }

  const siteUrl = getSiteUrl()
  const productUrl = `${siteUrl}/products/${encodeURIComponent(slug)}`

  const breadcrumbItems = [
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    ...(product.category?.name && product.category?.slug?.current
      ? [
          {
            name: product.category.name.trim(),
            path: `/categories/${encodeURIComponent(product.category.slug.current)}`,
          },
        ]
      : []),
    {
      name: product.title,
      path: `/products/${encodeURIComponent(slug)}`,
    },
  ]

  const faqSchema = Array.isArray(product.faqs) ? buildFaqSchema(product.faqs) : null
  const reviewEntries = reviews.slice(0, 5).map((rev) => ({
    '@type': 'Review',
    author: {
      '@type': 'Person',
      name: rev.userName,
    },
    datePublished: rev.reviewDate,
    reviewBody: rev.comment,
    ...(rev.title ? { name: rev.title } : {}),
    reviewRating: {
      '@type': 'Rating',
      ratingValue: rev.rating,
      bestRating: 5,
      worstRating: 1,
    },
  }))

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.title,
        description: product.seoDescription || product.shortDescription || product.title,
        url: productUrl,
        image: images.map((img) => img.url),
        ...(defaultVariant?.sku ? { sku: defaultVariant.sku } : {}),
        ...(product.category?.name ? { category: product.category.name.trim() } : {}),
        ...(product.brand?.name
          ? { brand: { '@type': 'Brand', name: product.brand.name } }
          : {}),
        offers: {
          '@type': 'Offer',
          url: productUrl,
          priceCurrency: 'INR',
          price,
          availability: isAvailable
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'Organization',
            name: 'ThreadHome',
            url: siteUrl,
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: {
              '@type': 'MonetaryAmount',
              value: 0,
              currency: 'INR',
            },
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'IN',
            },
          },
          hasMerchantReturnPolicy: {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7,
            returnMethod: 'https://schema.org/ReturnByMail',
            returnFees: 'https://schema.org/FreeReturn',
          },
        },
        ...(totalReviews > 0
          ? {
              aggregateRating: {
                '@type': 'AggregateRating',
                ratingValue: Number(averageRating.toFixed(1)),
                reviewCount: totalReviews,
              },
              review: reviewEntries,
            }
          : {}),
      },
      buildBreadcrumbSchema(siteUrl, breadcrumbItems),
      ...(faqSchema ? [faqSchema] : []),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-4 sm:pt-6 pb-8 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <ProductBreadcrumb
            productTitle={product.title}
            categoryName={product.category?.name}
            categorySlug={product.category?.slug?.current}
            brandName={product.brand?.name}
            brandSlug={product.brand?.slug?.current}
          />
          
          <div className="flex flex-col gap-4 sm:gap-6 lg:grid lg:grid-cols-2 lg:gap-12 mb-8 sm:mb-10">
            {/* Left Side - Product Images */}
            <div className="w-full order-2 lg:order-none">
              <ProductImageCarousel images={images} productTitle={product.title} />
            </div>

            {/* Right Side - Product Actions */}
            <div className="contents lg:block lg:w-full">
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
              />
            </div>
          </div>

          {/* Product-Specific Seeded Price History Section */}
          <div className="mb-8 sm:mb-10">
            <PriceRangeChart
              productId={product._id}
              productTitle={product.title}
              price={price}
              compareAtPrice={compareAtPrice}
              brandName={product.brand?.name}
            />
          </div>
        </div>

        {/* Sticky Tabs and Content Sections */}
        <ProductSections 
          product={productWithReviews}
          productImage={images[0]?.url || ''}
        />

        {/* Floating Product Dock (Settles Below Support Section on Scroll) */}
        <StickyHeader
          title={product.title}
          price={price}
          compareAtPrice={compareAtPrice}
          productId={product._id}
          productImage={images[0]?.url || ''}
          productUrl={productUrl}
          brand={product.brand?.name}
          category={product.category?.name}
          deliveryInfo={product.deliveryInfo}
          supportInfo={product.supportInfo}
          specifications={product.specifications}
          features={product.features}
          variantId={variantId}
          isAvailable={isAvailable}
        />
      </main>
      <Footer />
      </div>
    </>
  )
}

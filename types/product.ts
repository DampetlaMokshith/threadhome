/**
 * Product type for frontend components
 * Matches the structure from productContent + Sanity Connect product
 */
export interface Product {
  _id: string
  _createdAt?: string
  publishedAt?: string
  title: string
  slug: {
    current: string
  }
  shortDescription?: string
  brand: {
    _id: string
    name: string
    slug: {
      current: string
    }
    logo?: unknown
  }
  category: {
    _id: string
    name: string
    slug: {
      current: string
    }
  }
  tags?: string[]
  isFeatured?: boolean
  isNewArrival?: boolean
  averageRating: number
  totalReviews: number
  keyFeatures?: string[]
  shopifyProduct: {
    _id: string
    store: {
      id: number
      gid: string
      title: string
      status: string
      vendor: string
      tags: string
      previewImageUrl: string
      priceRange: {
        minVariantPrice: number
        maxVariantPrice: number
      }
      variants: Array<{
        store: {
          id: number
          gid: string
          title: string
          price: number
          compareAtPrice: number | null
          inventory: {
            isAvailable: boolean
          }
        }
      }>
    }
  }
}

/**
 * Detailed product with all content fields
 */
export interface ProductDetail extends Product {
  features?: Array<{
    title: string
    description: string
    icon?: string
    image?: string
  }>
  specifications?: Array<{
    category: string
    specs: Array<{
      label: string
      value: string
    }>
    image?: string
  }>
  faqs?: Array<{
    question: string
    answer: string
  }>
  warrantyInfo?: string
  deliveryInfo?: string
  supportInfo?: string
  catalogUrl?: string
  seoTitle?: string
  seoDescription?: string
  publishedAt?: string
}

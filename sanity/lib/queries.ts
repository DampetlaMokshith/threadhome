// Common Sanity GROQ queries for ThreadHome - Updated for Sanity Connect

/**
 * Get all product content with Shopify data from Sanity Connect
 * Sanity Connect stores all Shopify data under store object
 */
export const getAllProductsQuery = `
  *[_type == "productContent" && isActive == true] | order(publishedAt desc, _createdAt desc) {
    _id,
    _createdAt,
    publishedAt,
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
    keyFeatures,
    shopifyProduct->{
      _id,
      store {
        id,
        gid,
        title,
        status,
        vendor,
        tags,
        previewImageUrl,
        priceRange {
          minVariantPrice,
          maxVariantPrice
        },
        variants[0...1]->{
          store {
            id,
            gid,
            title,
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

const productDetailFields = `
  _id,
  "title": coalesce(customTitle, shopifyProduct->store.title),
  slug,
  shortDescription,
  brand->{
    _id,
    name,
    slug,
    logo,
    description,
    website
  },
  category->{
    _id,
    name,
    slug,
    image
  },
  tags,
  isFeatured,
  isNewArrival,
  averageRating,
  totalReviews,
  keyFeatures,
  features[]{
    title,
    description,
    icon,
    image
  },
  specifications[]{
    category,
    specs[]{
      label,
      value
    },
    image
  },
  faqs[]{
    question,
    answer
  },
  warrantyInfo,
  deliveryInfo,
  supportInfo,
  "catalogUrl": productCatalog.asset->url,
  seoTitle,
  seoDescription,
  publishedAt,
  shopifyProduct->{
    _id,
    store {
      id,
      gid,
      title,
      status,
      vendor,
      productType,
      tags,
      descriptionHtml,
      previewImageUrl,
      priceRange {
        minVariantPrice,
        maxVariantPrice
      },
      slug {
        current
      },
      variants[]->{
        store {
          id,
          gid,
          title,
          sku,
          price,
          compareAtPrice,
          inventory {
            isAvailable,
            management,
            policy
          }
        }
      }
    }
  }
`

/**
 * Get single product content by slug ($slug) with all details.
 */
export const getProductBySlugQuery = `
  *[_type == "productContent" && slug.current == $slug && isActive == true][0] {
    ${productDetailFields}
  }
`

/**
 * Resolve canonical slug by Sanity productContent document _id ($id).
 */
export const getProductSlugByIdQuery = `
  *[_type == "productContent" && _id == $id && isActive == true][0] {
    "slug": slug.current
  }
`

/**
 * Get all brands
 */
export const getAllBrandsQuery = `
  *[_type == "brand"] | order(name asc) {
    _id,
    name,
    slug,
    logo,
    description,
    website,
    isFeatured
  }
`

/**
 * Get all categories
 */
export const getAllCategoriesQuery = `
  *[_type == "category"] | order(displayOrder asc, name asc) {
    _id,
    name,
    slug,
    image,
    parent->{
      _id,
      name,
      slug
    },
    displayOrder,
    isFeatured
  }
`

/**
 * Server-only: Get reviews for a product ($productId).
 * Caller must strip userEmail before passing review data to Client Components.
 */
export const getProductReviewsQuery = `
  *[_type == "review" && productContent._ref == $productId] | order(reviewDate desc) {
    _id,
    userName,
    userEmail,
    rating,
    title,
    comment,
    reviewImages,
    isVerifiedPurchase,
    helpfulCount,
    reviewDate
  }
`

/**
 * Get total product count
 */
export const getTotalProductCountQuery = `
  count(*[_type == "productContent" && isActive == true])
`

const catalogCardFields = `
  _id,
  _createdAt,
  publishedAt,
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
      tags,
      previewImageUrl,
      priceRange {
        minVariantPrice,
        maxVariantPrice
      },
      variants[0...1]->{
        store {
          id,
          gid,
          title,
          price,
          compareAtPrice,
          inventory {
            isAvailable
          }
        }
      }
    }
  }
`

export const getBrandBySlugQuery = `
  *[_type == "brand" && slug.current == $slug][0] {
    _id,
    name,
    slug,
    logo,
    description,
    website
  }
`

export const getProductsByBrandQuery = `
  *[_type == "productContent" && brand->slug.current == $slug && isActive == true] | order(publishedAt desc, _createdAt desc) {
    ${catalogCardFields}
  }
`

export const getCategoryBySlugQuery = `
  *[_type == "category" && slug.current == $slug][0] {
    _id,
    name,
    slug,
    image,
    description
  }
`

export const getProductsByCategoryQuery = `
  *[_type == "productContent" && category->slug.current == $slug && isActive == true] | order(publishedAt desc, _createdAt desc) {
    ${catalogCardFields}
  }
`

export const searchProductsQuery = `
  *[_type == "productContent" && isActive == true && (
    title match $searchPattern ||
    customTitle match $searchPattern ||
    shortDescription match $searchPattern ||
    shopifyProduct->store.title match $searchPattern ||
    brand->name match $searchPattern ||
    category->name match $searchPattern ||
    tags[] match $searchPattern
  )] | order(isFeatured desc, publishedAt desc, _createdAt desc) {
    ${catalogCardFields}
  }
`

export const getHomePromoCategoriesQuery = `
  *[_type == "category"] | order(displayOrder asc, name asc) [0...4] {
    _id,
    name,
    "slug": slug.current
  }
`

export const getActiveCouponQuery = `
  *[_type == "coupon" && isActive == true] | order(_updatedAt desc)[0] {
    code,
    discountType,
    discountValue,
    endDate,
    minimumOrderValue
  }
`

export const getSitemapDataQuery = `{
  "products": *[_type == "productContent" && isActive == true && defined(slug.current)] | order(isFeatured desc, publishedAt desc) {
    _id,
    "title": coalesce(customTitle, shopifyProduct->store.title),
    "slug": slug.current,
    shortDescription,
    "price": shopifyProduct->store.priceRange.minVariantPrice,
    "imageUrl": shopifyProduct->store.previewImageUrl,
    "brandName": brand->name,
    "categoryName": category->name,
    "categorySlug": category->slug.current,
    _updatedAt
  },
  "brands": *[_type == "brand" && defined(slug.current)] | order(name asc) {
    name,
    "slug": slug.current,
    description,
    website,
    _updatedAt
  },
  "categories": *[_type == "category" && defined(slug.current)] | order(displayOrder asc, name asc) {
    name,
    "slug": slug.current,
    description,
    _updatedAt
  }
}`

export const getHomeFeaturedReviewsQuery = `
  *[_type == "review" && rating >= 4 && defined(comment)] | order(isVerifiedPurchase desc, rating desc, reviewDate desc)[0...8] {
    _id,
    userName,
    userEmail,
    rating,
    comment,
    isVerifiedPurchase,
    "productTitle": coalesce(productContent->customTitle, productContent->shopifyProduct->store.title)
  }
`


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


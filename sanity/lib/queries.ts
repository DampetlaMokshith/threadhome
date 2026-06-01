// Common Sanity GROQ queries for ThreadHome - Updated for Sanity Connect

/**
 * Get all product content with Shopify data from Sanity Connect
 * Sanity Connect stores all Shopify data under store object
 */
export const getAllProductsQuery = `
  *[_type == "productContent" && isActive == true] | order(publishedAt desc, _createdAt desc) {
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

/**
 * Get single product content by slug with all details
 */
export const getProductBySlugQuery = (slug: string) => `
  *[_type == "productContent" && slug.current == "${slug}" && isActive == true][0] {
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
  }
`

/**
 * Get products by brand slug
 */
export const getProductsByBrandQuery = (brandSlug: string) => `
  *[_type == "productContent" && brand->slug.current == "${brandSlug}" && isActive == true] | order(publishedAt desc) {
    _id,
    "title": coalesce(customTitle, shopifyProduct->title),
    slug,
    brand->{
      name,
      slug,
      logo
    },
    category->{
      name,
      slug
    },
    averageRating,
    totalReviews,
    tags,
    shopifyProduct->{
      "mainImage": images[0]{
        src,
        altText
      },
      "defaultVariant": variants[0]{
        price,
        compareAtPrice,
        availableForSale
      },
      availableForSale
    }
  }
`

/**
 * Get products by category slug
 */
export const getProductsByCategoryQuery = (categorySlug: string) => `
  *[_type == "productContent" && category->slug.current == "${categorySlug}" && isActive == true] | order(publishedAt desc) {
    _id,
    "title": coalesce(customTitle, shopifyProduct->title),
    slug,
    brand->{
      name,
      slug,
      logo
    },
    category->{
      name,
      slug
    },
    averageRating,
    totalReviews,
    tags,
    shopifyProduct->{
      "mainImage": images[0]{
        src,
        altText
      },
      "defaultVariant": variants[0]{
        price,
        compareAtPrice,
        availableForSale
      },
      availableForSale
    }
  }
`

/**
 * Get featured products
 */
export const getFeaturedProductsQuery = `
  *[_type == "productContent" && isFeatured == true && isActive == true] | order(publishedAt desc) [0...8] {
    _id,
    "title": coalesce(customTitle, shopifyProduct->title),
    slug,
    brand->{
      name
    },
    tags,
    shopifyProduct->{
      "mainImage": images[0]{
        src,
        altText
      },
      "defaultVariant": variants[0]{
        price,
        compareAtPrice
      }
    }
  }
`

/**
 * Get new arrival products
 */
export const getNewArrivalProductsQuery = `
  *[_type == "productContent" && isNewArrival == true && isActive == true] | order(publishedAt desc) [0...8] {
    _id,
    "title": coalesce(customTitle, shopifyProduct->title),
    slug,
    brand->{
      name
    },
    tags,
    shopifyProduct->{
      "mainImage": images[0]{
        src,
        altText
      },
      "defaultVariant": variants[0]{
        price,
        compareAtPrice
      }
    }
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
 * Get single brand by slug
 */
export const getBrandBySlugQuery = (slug: string) => `
  *[_type == "brand" && slug.current == "${slug}"][0] {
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
 * Get single category by slug
 */
export const getCategoryBySlugQuery = (slug: string) => `
  *[_type == "category" && slug.current == "${slug}"][0] {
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
 * Get reviews for a product
 */
export const getProductReviewsQuery = (productId: string) => `
  *[_type == "review" && productContent._ref == "${productId}"] | order(reviewDate desc) {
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
 * Get all active coupons
 */
export const getActiveCouponsQuery = `
  *[_type == "coupon" && isActive == true && validUntil > now()] | order(createdAt desc) {
    _id,
    code,
    description,
    discountType,
    discountValue,
    minOrderValue,
    maxDiscount,
    validUntil,
    usageLimit,
    usageCount
  }
`

/**
 * Get FAQ by product ID
 */
export const getFAQByProductQuery = (productId: string) => `
  *[_type == "faq" && product._ref == "${productId}"] | order(displayOrder asc) {
    _id,
    question,
    answer,
    displayOrder
  }
`

/**
 * Get all FAQ
 */
export const getAllFAQQuery = `
  *[_type == "faq"] | order(displayOrder asc) {
    _id,
    question,
    answer,
    product->{
      _id,
      title
    },
    displayOrder
  }
`

/**
 * Search products by query
 */
export const searchProductsQuery = (searchTerm: string) => `
  *[_type == "productContent" && isActive == true && (
    customTitle match "${searchTerm}*" ||
    shopifyProduct->title match "${searchTerm}*" ||
    shopifyProduct->vendor match "${searchTerm}*" ||
    shopifyProduct->productType match "${searchTerm}*" ||
    tags[] match "${searchTerm}*"
  )] | order(_score desc) [0...20] {
    _id,
    "title": coalesce(customTitle, shopifyProduct->title),
    slug,
    brand->{
      name
    },
    shopifyProduct->{
      "mainImage": images[0]{
        src,
        altText
      },
      "defaultVariant": variants[0]{
        price,
        compareAtPrice
      }
    }
  }
`

/**
 * Get total product count
 */
export const getTotalProductCountQuery = `
  count(*[_type == "productContent" && isActive == true])
`


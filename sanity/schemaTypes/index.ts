import { type SchemaTypeDefinition } from 'sanity'

import { productType } from './product'
import { productVariantType } from './productVariant'
import { productContentType } from './productContent'
import { brandType } from './brand'
import { categoryType } from './category'
import { reviewType } from './review'
import { couponType } from './coupon'
import { faqType } from './faq'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    // Shopify Integration (Sanity Connect)
    productType, // Shopify products
    productVariantType, // Product variants
    productContentType, // Enhanced content layer
    
    // Supporting Schemas
    brandType,
    categoryType,
    reviewType,
    couponType,
    faqType,
  ],
}

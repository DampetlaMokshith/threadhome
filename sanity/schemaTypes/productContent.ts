import { defineField, defineType } from 'sanity'

/**
 * Product Content Schema
 * Enhanced content layer for Shopify products
 * Links to product type created by Sanity Connect
 */
export const productContentType = defineType({
  name: 'productContent',
  title: 'Product Content',
  type: 'document',
  preview: {
    select: {
      customTitle: 'customTitle',
      shopifyTitle: 'shopifyProduct.store.title',
      brand: 'brand.name',
      slug: 'slug.current',
      isActive: 'isActive',
      shortDescription: 'shortDescription',
    },
    prepare({ customTitle, shopifyTitle, brand, slug, isActive, shortDescription }) {
      const title = customTitle || shopifyTitle || 'Untitled Product'
      const subtitle = shortDescription || `${brand || 'No brand'} • /${slug || 'no-slug'} • ${isActive ? '✓ Active' : '✗ Inactive'}`
      
      return {
        title: title,
        subtitle: subtitle,
      }
    },
  },
  fields: [
    // === SHOPIFY LINK ===
    defineField({
      name: 'shopifyProduct',
      title: 'Linked Shopify Product',
      type: 'reference',
      to: [{ type: 'product' }],
      validation: (Rule) => Rule.required(),
      description: 'Select the Shopify product synced from Shopify via Sanity Connect',
    }),

    // === BASIC INFO ===
    defineField({
      name: 'slug',
      title: 'URL Slug',
      type: 'slug',
      options: {
        source: 'customTitle',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
      description: 'Used in /products/[slug] URL - Generate from custom title or edit manually',
    }),

    defineField({
      name: 'customTitle',
      title: 'Custom Display Title',
      type: 'string',
      description: 'Optional. If empty, uses Shopify product title',
    }),

    defineField({
      name: 'shortDescription',
      title: 'Short Description',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.max(200),
      description: 'Brief product summary for cards and search results',
    }),

    // === CATEGORIZATION ===
    defineField({
      name: 'brand',
      title: 'Brand',
      type: 'reference',
      to: [{ type: 'brand' }],
      validation: (Rule) => Rule.required(),
      description: 'Product brand/manufacturer',
    }),

    defineField({
      name: 'category',
      title: 'Category',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: (Rule) => Rule.required(),
      description: 'Primary product category',
    }),

    // === TAGS & BADGES ===
    defineField({
      name: 'tags',
      title: 'Display Tags',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'Tags shown on product cards (e.g., "CASHBACK", "BEST SELLER")',
      options: {
        layout: 'tags',
      },
    }),

    defineField({
      name: 'isFeatured',
      title: 'Featured Product',
      type: 'boolean',
      initialValue: false,
      description: 'Show on homepage/featured sections',
    }),

    defineField({
      name: 'isNewArrival',
      title: 'New Arrival',
      type: 'boolean',
      initialValue: false,
      description: 'Mark as new arrival',
    }),

    // === RATINGS & REVIEWS ===
    defineField({
      name: 'averageRating',
      title: 'Average Rating',
      type: 'number',
      validation: (Rule) => Rule.min(0).max(5).precision(1),
      initialValue: 0,
      description: 'Calculated from approved reviews',
    }),

    defineField({
      name: 'totalReviews',
      title: 'Total Reviews',
      type: 'number',
      validation: (Rule) => Rule.min(0).integer(),
      initialValue: 0,
      description: 'Count of approved reviews',
    }),

    // === KEY FEATURES ===
    defineField({
      name: 'keyFeatures',
      title: 'Key Features',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (Rule) => Rule.max(8),
      description: 'Bullet points of main features (max 8)',
    }),

    defineField({
      name: 'features',
      title: 'Detailed Features',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {
              name: 'title',
              type: 'string',
              title: 'Feature Title',
              validation: (Rule) => Rule.required(),
            },
            {
              name: 'description',
              type: 'text',
              title: 'Feature Description',
              rows: 3,
            },
            {
              name: 'icon',
              type: 'string',
              title: 'Icon Name (lucide-react)',
              description: 'e.g., "Zap", "Shield", "Award"',
            },
            {
              name: 'image',
              type: 'image',
              title: 'Feature Image',
              options: { hotspot: true },
            },
          ],
          preview: {
            select: {
              title: 'title',
              icon: 'icon',
            },
            prepare({ title, icon }) {
              return {
                title: title || 'Untitled Feature',
                subtitle: icon ? `Icon: ${icon}` : 'No icon',
              }
            },
          },
        },
      ],
      description: 'Rich feature sections with images',
    }),

    // === SPECIFICATIONS ===
    defineField({
      name: 'specifications',
      title: 'Technical Specifications',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {
              name: 'category',
              type: 'string',
              title: 'Category',
              description: 'e.g., "Dimensions", "Performance", "Connectivity"',
            },
            {
              name: 'specs',
              type: 'array',
              title: 'Specs',
              of: [
                {
                  type: 'object',
                  fields: [
                    { name: 'label', type: 'string', title: 'Label' },
                    { name: 'value', type: 'string', title: 'Value' },
                  ],
                },
              ],
            },
            {
              name: 'image',
              type: 'image',
              title: 'Specification Image',
              options: { hotspot: true },
            },
          ],
          preview: {
            select: {
              category: 'category',
              count: 'specs.length',
            },
            prepare({ category, count }) {
              return {
                title: category || 'Unnamed Category',
                subtitle: `${count || 0} specifications`,
              }
            },
          },
        },
      ],
    }),

    // === SPECIFICATION IMAGE ===
    defineField({
      name: 'specificationImage',
      title: 'Specification Image',
      type: 'image',
      options: { hotspot: true },
      description: 'Main image to display above the specifications table',
    }),

    // === FAQ ===
    defineField({
      name: 'faqs',
      title: 'Product FAQs',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {
              name: 'question',
              type: 'string',
              title: 'Question',
              validation: (Rule) => Rule.required(),
            },
            {
              name: 'answer',
              type: 'text',
              title: 'Answer',
              rows: 4,
              validation: (Rule) => Rule.required(),
            },
          ],
          preview: {
            select: {
              question: 'question',
            },
            prepare({ question }) {
              return {
                title: question || 'No question',
              }
            },
          },
        },
      ],
    }),

    // === REVIEWS ===
    // Reviews are stored as standalone Sanity documents (type: 'review') that
    // reference this productContent via productContent._ref.
    // They are NOT embedded here. The averageRating and totalReviews fields
    // above are kept as a denormalised cache — auto-synced by the API on
    // every review create and delete so product cards stay accurate.

    // === ADDITIONAL INFO ===
    defineField({
      name: 'warrantyInfo',
      title: 'Warranty Information',
      type: 'text',
      rows: 3,
      description: 'Warranty details and terms',
    }),

    defineField({
      name: 'deliveryInfo',
      title: 'Delivery Information',
      type: 'text',
      rows: 3,
      description: 'Shipping and delivery details',
    }),

    defineField({
      name: 'supportInfo',
      title: 'Support Information',
      type: 'text',
      rows: 3,
      description: 'Customer support and service details',
    }),

    defineField({
      name: 'productCatalog',
      title: 'Product Catalog PDF',
      type: 'file',
      options: {
        accept: 'application/pdf',
      },
      description: 'Downloadable product catalog or manual',
    }),

    // === SEO ===
    defineField({
      name: 'seoTitle',
      title: 'SEO Title',
      type: 'string',
      validation: (Rule) => Rule.max(60),
      description: 'Custom SEO title (max 60 chars)',
    }),

    defineField({
      name: 'seoDescription',
      title: 'SEO Description',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.max(160),
      description: 'Meta description for search engines (max 160 chars)',
    }),

    // === METADATA ===
    defineField({
      name: 'publishedAt',
      title: 'Published At',
      type: 'datetime',
      description: 'When this content goes live',
    }),

    defineField({
      name: 'isActive',
      title: 'Content Active',
      type: 'boolean',
      initialValue: true,
      description: 'Disable to hide from frontend without deleting',
    }),
  ],
})

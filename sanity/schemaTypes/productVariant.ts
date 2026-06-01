import { defineType, defineField } from 'sanity'

/**
 * Product Variant Schema for Sanity Connect
 * Matches the exact document structure that Sanity Connect creates
 * All data is nested under 'store' field
 */
export const productVariantType = defineType({
  name: 'productVariant',
  title: 'Product Variant (Shopify)',
  type: 'document',
  fields: [
    defineField({
      name: 'store',
      title: 'Shopify Variant Data',
      type: 'object',
      options: {
        collapsible: true,
        collapsed: false,
      },
      fields: [
        // === CORE IDENTIFIERS ===
        {
          name: 'id',
          title: 'Shopify Variant ID',
          type: 'number',
          readOnly: true,
        },
        {
          name: 'gid',
          title: 'Global ID',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'title',
          title: 'Variant Title',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'sku',
          title: 'SKU',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'status',
          title: 'Status',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'isDeleted',
          title: 'Is Deleted',
          type: 'boolean',
          readOnly: true,
        },
        {
          name: 'createdAt',
          title: 'Created At',
          type: 'datetime',
          readOnly: true,
        },

        // === PRODUCT RELATIONSHIP ===
        {
          name: 'productId',
          title: 'Product ID',
          type: 'number',
          readOnly: true,
        },
        {
          name: 'productGid',
          title: 'Product Global ID',
          type: 'string',
          readOnly: true,
        },

        // === PRICING ===
        {
          name: 'price',
          title: 'Price',
          type: 'number',
          readOnly: true,
        },
        {
          name: 'compareAtPrice',
          title: 'Compare At Price',
          type: 'number',
          readOnly: true,
        },

        // === INVENTORY ===
        {
          name: 'inventory',
          title: 'Inventory',
          type: 'object',
          readOnly: true,
          fields: [
            { name: 'isAvailable', type: 'boolean', title: 'Is Available' },
            { name: 'policy', type: 'string', title: 'Policy' },
          ],
        },

        // === OPTIONS ===
        {
          name: 'option1',
          title: 'Option 1',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'option2',
          title: 'Option 2',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'option3',
          title: 'Option 3',
          type: 'string',
          readOnly: true,
        },

        // === SHOP INFO ===
        {
          name: 'shop',
          title: 'Shop',
          type: 'object',
          readOnly: true,
          fields: [{ name: 'domain', type: 'string', title: 'Domain' }],
        },
      ],
    }),
  ],

  preview: {
    select: {
      title: 'store.title',
      price: 'store.price',
      comparePrice: 'store.compareAtPrice',
      available: 'store.inventory.isAvailable',
    },
    prepare({ title, price, comparePrice, available }) {
      const priceDisplay =
        comparePrice && comparePrice > price
          ? `₹${price} (was ₹${comparePrice})`
          : `₹${price || 0}`
      const availStatus = available ? 'Available' : 'Out of stock'

      return {
        title: title || 'Default Variant',
        subtitle: `${priceDisplay} • ${availStatus}`,
      }
    },
  },
})

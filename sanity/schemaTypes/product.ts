import { defineType, defineField } from 'sanity'

/**
 * Product Schema for Sanity Connect
 * Matches the exact document structure that Sanity Connect creates
 * All data is nested under 'store' field
 */
export const productType = defineType({
  name: 'product',
  title: 'Product (Shopify)',
  type: 'document',
  fields: [
    defineField({
      name: 'store',
      title: 'Shopify Product Data',
      type: 'object',
      options: {
        collapsible: true,
        collapsed: false,
      },
      fields: [
        // === CORE IDENTIFIERS ===
        {
          name: 'id',
          title: 'Shopify Product ID',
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
          title: 'Product Title',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'descriptionHtml',
          title: 'Description HTML',
          type: 'text',
          readOnly: true,
        },
        {
          name: 'slug',
          title: 'URL Slug',
          type: 'slug',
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

        // === PRODUCT INFO ===
        {
          name: 'vendor',
          title: 'Vendor',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'productType',
          title: 'Product Type',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'tags',
          title: 'Tags',
          type: 'string',
          readOnly: true,
        },
        {
          name: 'previewImageUrl',
          title: 'Preview Image URL',
          type: 'url',
          readOnly: true,
        },

        // === PRICING ===
        {
          name: 'priceRange',
          title: 'Price Range',
          type: 'object',
          readOnly: true,
          fields: [
            { name: 'minVariantPrice', type: 'number', title: 'Min Price' },
            { name: 'maxVariantPrice', type: 'number', title: 'Max Price' },
          ],
        },

        // === OPTIONS ===
        {
          name: 'options',
          title: 'Product Options',
          type: 'array',
          readOnly: true,
          of: [
            {
              type: 'object',
              fields: [
                { name: 'name', type: 'string', title: 'Option Name' },
                { name: 'values', type: 'array', of: [{ type: 'string' }], title: 'Values' },
              ],
            },
          ],
        },

        // === VARIANTS ===
        {
          name: 'variants',
          title: 'Variants',
          type: 'array',
          readOnly: true,
          of: [
            {
              type: 'reference',
              to: [{ type: 'productVariant' }],
              weak: true,
            },
          ],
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
      vendor: 'store.vendor',
      status: 'store.status',
      price: 'store.priceRange.minVariantPrice',
    },
    prepare({ title, vendor, status, price }) {
      return {
        title: title || 'Untitled Product',
        subtitle: `${vendor || 'No vendor'} • ₹${price || 0} • ${status || 'draft'}`,
      }
    },
  },
})

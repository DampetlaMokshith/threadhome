import { defineField, defineType } from 'sanity'

export const faqType = defineType({
  name: 'faq',
  title: 'FAQ',
  type: 'document',
  fields: [
    defineField({
      name: 'question',
      title: 'Question',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'answer',
      title: 'Answer',
      type: 'text',
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'faqType',
      title: 'FAQ Type',
      type: 'string',
      options: {
        list: [
          { title: 'Product Specific', value: 'product' },
          { title: 'General E-commerce', value: 'general' },
          { title: 'Shipping & Delivery', value: 'shipping' },
          { title: 'Returns & Refunds', value: 'returns' },
          { title: 'Payment', value: 'payment' },
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'productContent',
      title: 'Related Product',
      type: 'reference',
      to: [{ type: 'productContent' }],
      description: 'Only for product-specific FAQs - links to product content',
      hidden: ({ parent }) => parent?.faqType !== 'product',
    }),
    defineField({
      name: 'displayOrder',
      title: 'Display Order',
      type: 'number',
      validation: (Rule) => Rule.integer().min(0),
      initialValue: 0,
    }),
    defineField({
      name: 'isActive',
      title: 'Active',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'question',
      type: 'faqType',
      product: 'product.title',
    },
    prepare(selection) {
      const { title, type, product } = selection
      return {
        title: title,
        subtitle: product ? `${type} - ${product}` : type,
      }
    },
  },
})

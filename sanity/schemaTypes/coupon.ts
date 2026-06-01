import { defineField, defineType } from 'sanity'

export const couponType = defineType({
  name: 'coupon',
  title: 'Coupon',
  type: 'document',
  fields: [
    defineField({
      name: 'code',
      title: 'Coupon Code',
      type: 'string',
      validation: (Rule) => Rule.required().uppercase(),
      description: 'Unique coupon code (e.g., SAVE20)',
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 2,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'discountType',
      title: 'Discount Type',
      type: 'string',
      options: {
        list: [
          { title: 'Percentage', value: 'percentage' },
          { title: 'Fixed Amount', value: 'fixed' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'discountValue',
      title: 'Discount Value',
      type: 'number',
      validation: (Rule) => Rule.required().positive(),
      description: 'Percentage (e.g., 20) or Fixed amount (e.g., 500)',
    }),
    defineField({
      name: 'minimumOrderValue',
      title: 'Minimum Order Value (₹)',
      type: 'number',
      validation: (Rule) => Rule.min(0),
      initialValue: 0,
    }),
    defineField({
      name: 'maximumDiscount',
      title: 'Maximum Discount (₹)',
      type: 'number',
      description: 'Max discount for percentage coupons',
    }),
    defineField({
      name: 'applicableProducts',
      title: 'Applicable Products',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'productContent' }] }],
      description: 'Leave empty for all products',
    }),
    defineField({
      name: 'applicableBrands',
      title: 'Applicable Brands',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'brand' }] }],
      description: 'Leave empty for all brands',
    }),
    defineField({
      name: 'applicableCategories',
      title: 'Applicable Categories',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'category' }] }],
      description: 'Leave empty for all categories',
    }),
    defineField({
      name: 'usageLimit',
      title: 'Total Usage Limit',
      type: 'number',
      validation: (Rule) => Rule.integer().min(1),
      description: 'Total times this coupon can be used',
    }),
    defineField({
      name: 'usageLimitPerUser',
      title: 'Usage Limit Per User',
      type: 'number',
      validation: (Rule) => Rule.integer().min(1),
      initialValue: 1,
    }),
    defineField({
      name: 'currentUsageCount',
      title: 'Current Usage Count',
      type: 'number',
      initialValue: 0,
      readOnly: true,
    }),
    defineField({
      name: 'startDate',
      title: 'Start Date',
      type: 'datetime',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'endDate',
      title: 'End Date',
      type: 'datetime',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'isActive',
      title: 'Active',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'shopifyCouponId',
      title: 'Shopify Discount ID',
      type: 'string',
      description: 'Link to Shopify discount code',
    }),
  ],
  preview: {
    select: {
      title: 'code',
      description: 'description',
      isActive: 'isActive',
      discountValue: 'discountValue',
      discountType: 'discountType',
    },
    prepare(selection) {
      const { title, description, isActive, discountValue, discountType } = selection
      const discount = discountType === 'percentage' ? `${discountValue}%` : `₹${discountValue}`
      return {
        title: title,
        subtitle: `${discount} - ${isActive ? '✅ Active' : '❌ Inactive'} - ${description}`,
      }
    },
  },
})

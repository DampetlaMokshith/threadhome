import { NextResponse } from 'next/server'
import { client } from '@/sanity/lib/client'
import { getSitemapDataQuery } from '@/sanity/lib/queries'
import { getSiteUrl } from '@/lib/seo'
import { ABOUT_FAQS } from '@/lib/store-faqs'

export const revalidate = 3600

interface LlmsDirectoryPayload {
  products: Array<{
    title?: string
    slug: string
    shortDescription?: string
    price?: number
    brandName?: string
    categoryName?: string
  }>
  brands: Array<{
    name: string
    slug: string
    description?: string
    website?: string
  }>
  categories: Array<{
    name: string
    slug: string
    description?: string
  }>
}

export async function GET() {
  const siteUrl = getSiteUrl()
  const data = await client
    .fetch<LlmsDirectoryPayload>(getSitemapDataQuery)
    .catch((): LlmsDirectoryPayload => ({ products: [], brands: [], categories: [] }))

  const lines: string[] = [
    '# ThreadHome — Home Appliances & Consumer Electronics (India)',
    '',
    '> ThreadHome is an Indian flagship home appliance and electronics storefront based in Indiranagar, Bengaluru, offering curated 4K Smart TVs, inverter refrigerators, and washing machines with free insured express delivery across India, 7-day easy returns, GST tax invoicing, and a complimentary 2-year warranty.',
    '',
    '## Store Highlights & Verified Policies',
    '- **Delivery:** Free insured express shipping across India (2–4 business days).',
    '- **Warranty:** Complimentary 2-year warranty across curated appliances.',
    '- **Returns:** 7-day easy return window on unused appliances in original packaging.',
    '- **Installation:** Scheduled OEM technician wall-mount and demo within 24–48 hours for eligible appliances.',
    '- **Business Billing:** 15-digit GSTIN Input Tax Credit (ITC) invoicing supported.',
    '- **Support:** support@threadhome.in | +91 80 4123 8900 (Mon–Sat, 9am–7pm IST) | 100 Feet Road, Indiranagar, Bengaluru 560038.',
    '',
    '## Primary Hubs',
    `- [Home](${siteUrl}/): Featured appliances, live store coupons, and customer reviews.`,
    `- [All Products](${siteUrl}/products): Complete curated appliance catalog.`,
    `- [Categories](${siteUrl}/categories): Shop appliances by category.`,
    `- [Brands](${siteUrl}/brands): Shop authorized flagship appliance brands.`,
    `- [About & Support](${siteUrl}/about): Company overview, warranty terms, FAQs, and direct specialist desk.`,
    `- [Store Directory](${siteUrl}/directory): Complete HTML internal linking map across all categories, brands, and products.`,
    `- [XML Sitemap](${siteUrl}/sitemap.xml): Machine-readable sitemap.`,
    '',
  ]

  if (data.categories.length > 0) {
    lines.push('## Categories')
    for (const cat of data.categories) {
      const desc = cat.description ? `: ${cat.description}` : ''
      lines.push(`- [${cat.name.trim()}](${siteUrl}/categories/${encodeURIComponent(cat.slug)})${desc}`)
    }
    lines.push('')
  }

  if (data.brands.length > 0) {
    lines.push('## Flagship Brands')
    for (const brand of data.brands) {
      const official = brand.website ? ` (Official site: ${brand.website})` : ''
      const desc = brand.description ? ` — ${brand.description}` : ''
      lines.push(`- [${brand.name}](${siteUrl}/brands/${encodeURIComponent(brand.slug)})${official}${desc}`)
    }
    lines.push('')
  }

  if (data.products.length > 0) {
    lines.push('## Active Products')
    for (const prod of data.products) {
      const title = prod.title || prod.slug
      const priceText = typeof prod.price === 'number' && prod.price > 0
        ? ` — ₹${prod.price.toLocaleString('en-IN')}`
        : ''
      const meta = [prod.brandName, prod.categoryName?.trim()].filter(Boolean).join(' / ')
      const metaText = meta ? ` (${meta})` : ''
      const descText = prod.shortDescription ? `: ${prod.shortDescription}` : ''
      lines.push(
        `- [${title}](${siteUrl}/products/${encodeURIComponent(prod.slug)})${metaText}${priceText}${descText}`
      )
    }
    lines.push('')
  }

  lines.push('## Frequently Asked Questions')
  for (const faq of ABOUT_FAQS) {
    lines.push(`### ${faq.question}`)
    lines.push(faq.answer)
    lines.push('')
  }

  return new NextResponse(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}

import type { MetadataRoute } from 'next'
import { client } from '@/sanity/lib/client'
import { getSitemapDataQuery } from '@/sanity/lib/queries'
import { getSiteUrl } from '@/lib/seo'

interface SitemapDoc {
  slug: string
  _updatedAt?: string
}

interface SitemapPayload {
  products: SitemapDoc[]
  brands: SitemapDoc[]
  categories: SitemapDoc[]
}

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${siteUrl}/products`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/brands`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${siteUrl}/categories`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.6 },
  ]

  try {
    const data = await client.fetch<SitemapPayload>(getSitemapDataQuery)

    const productEntries: MetadataRoute.Sitemap = (data?.products || []).map((doc) => ({
      url: `${siteUrl}/products/${encodeURIComponent(doc.slug)}`,
      lastModified: doc._updatedAt ? new Date(doc._updatedAt) : undefined,
      changeFrequency: 'daily',
      priority: 0.8,
    }))

    const brandEntries: MetadataRoute.Sitemap = (data?.brands || []).map((doc) => ({
      url: `${siteUrl}/brands/${encodeURIComponent(doc.slug)}`,
      lastModified: doc._updatedAt ? new Date(doc._updatedAt) : undefined,
      changeFrequency: 'weekly',
      priority: 0.6,
    }))

    const categoryEntries: MetadataRoute.Sitemap = (data?.categories || []).map((doc) => ({
      url: `${siteUrl}/categories/${encodeURIComponent(doc.slug)}`,
      lastModified: doc._updatedAt ? new Date(doc._updatedAt) : undefined,
      changeFrequency: 'weekly',
      priority: 0.7,
    }))

    return [...staticRoutes, ...productEntries, ...categoryEntries, ...brandEntries]
  } catch {
    return staticRoutes
  }
}

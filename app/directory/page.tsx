import type { Metadata } from 'next'
import Link from 'next/link'
import { client } from '@/sanity/lib/client'
import { getSitemapDataQuery } from '@/sanity/lib/queries'
import {
  buildBreadcrumbSchema,
  buildCollectionPageSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'

export const revalidate = 3600

interface DirectoryPayload {
  products: Array<{
    _id?: string
    title?: string
    slug: string
    brandName?: string
    categoryName?: string
    categorySlug?: string
  }>
  brands: Array<{
    name: string
    slug: string
    website?: string
  }>
  categories: Array<{
    name: string
    slug: string
  }>
}

export const metadata: Metadata = buildPageMetadata({
  title: 'Store Directory & Internal Site Map',
  description:
    'Complete navigable store map of ThreadHome appliances across India — browse every category, flagship brand, and active product page.',
  canonical: '/directory',
  keywords: [
    ...CORE_KEYWORDS,
    'ThreadHome site map',
    'ThreadHome product directory',
  ],
})

export default async function DirectoryPage() {
  const siteUrl = getSiteUrl()
  const data = await client
    .fetch<DirectoryPayload>(getSitemapDataQuery)
    .catch((): DirectoryPayload => ({ products: [], brands: [], categories: [] }))

  const productsByCategory = new Map<string, DirectoryPayload['products']>()
  for (const prod of data.products || []) {
    const key = prod.categoryName?.trim() || 'Appliances'
    const list = productsByCategory.get(key) || []
    list.push(prod)
    productsByCategory.set(key, list)
  }

  const allUrls = [
    { name: 'Home', url: '/' },
    { name: 'All Products', url: '/products' },
    { name: 'Categories', url: '/categories' },
    { name: 'Brands', url: '/brands' },
    { name: 'About & Support', url: '/about' },
    ...(data.categories || []).map((c) => ({
      name: c.name.trim(),
      url: `/categories/${encodeURIComponent(c.slug)}`,
    })),
    ...(data.brands || []).map((b) => ({
      name: b.name,
      url: `/brands/${encodeURIComponent(b.slug)}`,
    })),
  ]

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildCollectionPageSchema({
        siteUrl,
        name: 'ThreadHome Store Directory & Internal Linking Map',
        description:
          'Organized index of all ThreadHome store hubs, appliance categories, flagship brands, and product pages.',
        path: '/directory',
        items: allUrls,
      }),
      buildBreadcrumbSchema(siteUrl, [
        { name: 'Home', path: '/' },
        { name: 'Store Directory', path: '/directory' },
      ]),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <div className="min-h-screen bg-white">
      <Navbar />

      <main className="pt-8 sm:pt-10 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-muted-foreground flex items-center gap-2">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground font-medium">Store Directory</span>
          </nav>

          <header className="border-b border-black/[0.08] pb-8 mb-10">
            <h1 className="type-h2 text-foreground mb-3">
              Store Directory &amp; Site Map
            </h1>
            <p className="type-body text-muted-foreground max-w-2xl">
              Explore every appliance category, flagship brand, product listing, and customer support resource across ThreadHome India.
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-12">
            <section aria-labelledby="dir-hubs">
              <h2 id="dir-hubs" className="type-title text-foreground mb-4">
                Core Store Pages
              </h2>
              <ul className="space-y-2.5 text-sm">
                <li><Link href="/" className="text-neutral-700 hover:text-black underline-offset-4 hover:underline">Home Showcase</Link></li>
                <li><Link href="/products" className="text-neutral-700 hover:text-black underline-offset-4 hover:underline">All Home Appliances</Link></li>
                <li><Link href="/categories" className="text-neutral-700 hover:text-black underline-offset-4 hover:underline">Shop by Category</Link></li>
                <li><Link href="/brands" className="text-neutral-700 hover:text-black underline-offset-4 hover:underline">Shop by Brand</Link></li>
                <li><Link href="/about" className="text-neutral-700 hover:text-black underline-offset-4 hover:underline">About ThreadHome, Warranty &amp; FAQs</Link></li>
                <li><Link href="/about#contact" className="text-neutral-700 hover:text-black underline-offset-4 hover:underline">Contact Bengaluru Support Desk</Link></li>
              </ul>
            </section>

            <section aria-labelledby="dir-categories">
              <h2 id="dir-categories" className="type-title text-foreground mb-4">
                Appliance Categories
              </h2>
              <ul className="space-y-2.5 text-sm">
                {(data.categories || []).map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/categories/${encodeURIComponent(cat.slug)}`}
                      className="text-neutral-700 hover:text-black underline-offset-4 hover:underline capitalize"
                    >
                      {cat.name.trim()}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="dir-brands">
              <h2 id="dir-brands" className="type-title text-foreground mb-4">
                Flagship Brands
              </h2>
              <ul className="space-y-2.5 text-sm">
                {(data.brands || []).map((brand) => (
                  <li key={brand.slug} className="flex items-center justify-between gap-2">
                    <Link
                      href={`/brands/${encodeURIComponent(brand.slug)}`}
                      className="text-neutral-700 hover:text-black underline-offset-4 hover:underline"
                    >
                      {brand.name}
                    </Link>
                    {brand.website && (
                      <a
                        href={brand.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-black"
                      >
                        Official site ↗
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section aria-labelledby="dir-products" className="border-t border-black/[0.08] pt-10">
            <h2 id="dir-products" className="type-title text-foreground mb-6">
              All Active Appliances by Category
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from(productsByCategory.entries()).map(([catName, catProducts]) => (
                <div key={catName} className="border border-black/[0.08] rounded-xl p-5 bg-[#fafaf9]">
                  <h3 className="text-base font-medium text-foreground mb-3 capitalize">
                    {catName} ({catProducts.length})
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {catProducts.map((prod) => (
                      <li key={prod.slug}>
                        <Link
                          href={`/products/${encodeURIComponent(prod.slug)}`}
                          className="text-neutral-700 hover:text-black underline-offset-4 hover:underline line-clamp-1"
                        >
                          {prod.title || prod.slug}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
      </div>
    </>
  )
}

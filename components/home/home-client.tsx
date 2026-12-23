'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { HeroCarousel } from '@/components/home/hero-carousel'
import { InfiniteRibbon } from '@/components/ui/infinite-ribbon'
import {
  BrandsAssuranceSection,
  ConciergeNetworkSection,
  CoverFlowShowcaseSection,
  FeaturedProductsSection,
  InteractiveShowcaseSection,
  ReviewsProofSection,
  StorefrontPulseSection,
  type HomeBrand,
  type HomeCategory,
} from '@/components/home/home-sections'
import { ABOUT_FAQS } from '@/lib/store-faqs'
import type { Product } from '@/types/product'

const HomeCornerAdBanner = dynamic(
  () => import('@/components/home/home-corner-ad-banner').then((m) => m.HomeCornerAdBanner),
  { ssr: false }
)

interface HomeClientProps {
  products: Product[]
  categories: HomeCategory[]
  brands: HomeBrand[]
}

export function HomeClient({ products, categories, brands }: HomeClientProps) {
  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#fafaf9]">
        {/* 1. Architectural Editorial Hero */}
        <HeroCarousel />

        {/* Architectural Assurance Ribbon */}
        <div className="bg-[#fafaf9] pb-6 sm:pb-8">
          <InfiniteRibbon
            repeat={6}
            duration={26}
            className="bg-[#f5f3f0] border-y border-black/[0.06] py-2.5 sm:py-3 text-xs sm:text-sm font-medium tracking-tight text-neutral-700"
          >
            Free Insured Delivery Across India &nbsp;·&nbsp; Complimentary 2-Year Warranty &nbsp;·&nbsp; 7-Day Easy Returns &nbsp;·&nbsp; BEE Energy-Efficient Flagships &nbsp;·&nbsp; Instant GST Tax Invoices
          </InfiniteRibbon>
        </div>

        {/* 2. Dark Obsidian 3D Cover Flow Showcase */}
        <CoverFlowShowcaseSection products={products} />

        {/* 3. Interactive Flagship Appliances & Category / Brand Pedestals */}
        <FeaturedProductsSection products={products} categories={categories} brands={brands} />

        {/* 4. Grainient-Style Interactive 3-Card Bento: Hob AI + Worldwide DotMap */}
        <ConciergeNetworkSection products={products} />

        {/* 5. Performance & Flagship Highlights (ShadcnSpace Card 03, 04, 05) */}
        <StorefrontPulseSection products={products} />

        {/* 6. Interactive Quick-Shop Demo (ShowcasePointer) */}
        <InteractiveShowcaseSection products={products} />

        {/* 7. Floating Obsidian Brand Partners & Service Standards */}
        <BrandsAssuranceSection brands={brands} />

        {/* 6. Customer Proof Metrics & Testimonials (NumberTicker) */}
        <ReviewsProofSection />

        {/* 7. Appliance Buying Guide & Answers */}
        <section
          aria-labelledby="home-aeo-guide"
          className="py-12 sm:py-16 bg-[#fafaf9] border-t border-black/[0.06] font-switzer"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-10">
              <div>
                <h2 id="home-aeo-guide" className="type-h2 text-foreground mb-2">
                  Appliance Buying Guide &amp; Answers
                </h2>
                <p className="type-body text-muted-foreground max-w-2xl">
                  Every ThreadHome appliance ships insured across India in 2–4 business days with BEE energy-efficient models, GST tax invoices, and a complimentary 2-year warranty.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-sm font-medium">
                <Link href="/products" className="text-foreground hover:underline underline-offset-4">
                  Browse All Products
                </Link>
                <span className="text-neutral-300" aria-hidden="true">/</span>
                <Link href="/brands" className="text-foreground hover:underline underline-offset-4">
                  Flagship Brands
                </Link>
                <span className="text-neutral-300" aria-hidden="true">/</span>
                <Link href="/directory" className="text-foreground hover:underline underline-offset-4">
                  Store Directory
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {ABOUT_FAQS.slice(0, 4).map((faq) => (
                <article
                  key={faq.question}
                  className="rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-2xs"
                >
                  <h3 className="text-base sm:text-lg font-medium text-foreground mb-2">
                    {faq.question}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {faq.answer}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-muted-foreground border-t border-black/[0.06] pt-6">
              <p>
                Verify appliance efficiency ratings via the official{' '}
                <a
                  href="https://beeindia.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground font-medium underline underline-offset-4"
                >
                  Bureau of Energy Efficiency (BEE India)
                </a>{' '}
                and safety certifications at{' '}
                <a
                  href="https://www.bis.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-foreground font-medium underline underline-offset-4"
                >
                  Bureau of Indian Standards (BIS)
                </a>
                .
              </p>
              <Link
                href="/about#contact"
                className="text-foreground font-medium hover:underline underline-offset-4"
              >
                Need help? Contact Indiranagar Desk →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <HomeCornerAdBanner />
      <Footer showProductCatalog={true} />
    </>
  )
}

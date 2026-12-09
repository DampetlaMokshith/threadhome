import type { Metadata } from 'next'
import { client } from '@/sanity/lib/client'
import {
  getActiveCouponQuery,
  getHomeFeaturedReviewsQuery,
  getHomePromoCategoriesQuery,
} from '@/sanity/lib/queries'
import { getAvatarsByEmails } from '@/lib/supabase/avatars'
import {
  buildFaqSchema,
  buildOrganizationSchema,
  buildPageMetadata,
  CORE_KEYWORDS,
  getSiteUrl,
  serializeJsonLd,
} from '@/lib/seo'
import { ABOUT_FAQS } from '@/lib/store-faqs'
import { HomeClient, type ActiveCoupon, type PromoCategory } from '@/components/home/home-client'
import type { MarqueeReviewCard } from '@/components/ui/marquee-reviews'

export const revalidate = 60

interface RawHomeReview {
  _id: string
  userName?: string
  userEmail?: string
  comment?: string
  isVerifiedPurchase?: boolean
  productTitle?: string
}

export const metadata: Metadata = buildPageMetadata({
  title: 'ThreadHome — Flagship Home Appliances & Smart TVs India',
  absoluteTitle: true,
  description:
    'Shop Samsung, LG, Sony & Dyson refrigerators, 4K smart TVs, and washing machines with free insured delivery across India, 7-day returns, and a 2-year warranty.',
  canonical: '/',
  keywords: [
    ...CORE_KEYWORDS,
    'Samsung Neo QLED 4K TV India',
    'LG washing machine India',
    'LG InstaView refrigerator',
  ],
})

export default async function HomePage() {
  const siteUrl = getSiteUrl()

  const [categories, activeCoupon, rawReviews] = await Promise.all([
    client
      .fetch<PromoCategory[]>(getHomePromoCategoriesQuery)
      .catch(() => []),
    client
      .fetch<ActiveCoupon | null>(getActiveCouponQuery)
      .catch(() => null),
    client
      .fetch<RawHomeReview[]>(getHomeFeaturedReviewsQuery)
      .catch(() => []),
  ])

  const validReviews = (rawReviews || []).filter(
    (r) => typeof r.userName === 'string' && typeof r.comment === 'string' && r.comment.trim().length > 0
  )
  const avatarMap = validReviews.length > 0
    ? await getAvatarsByEmails(validReviews.map((r) => r.userEmail))
    : new Map<string, string | null>()

  // Strip userEmail cleanly before passing public review cards to HomeClient
  const initialReviews: MarqueeReviewCard[] = validReviews.map((r) => {
    const email = r.userEmail?.trim().toLowerCase()
    const avatar = email ? (avatarMap.get(email) ?? null) : null
    const productSuffix = r.productTitle
      ? r.productTitle.length > 26
        ? `${r.productTitle.slice(0, 26)}…`
        : r.productTitle
      : r.isVerifiedPurchase
        ? 'Verified Buyer'
        : 'ThreadHome Customer'

    return {
      image: avatar,
      name: r.userName!.trim(),
      handle: productSuffix,
      review: r.comment!.trim(),
    }
  })

  const normalizedCategories = (categories || [])
    .filter((c) => c.slug && c.name)
    .map((c) => ({ ...c, name: c.name.trim() }))

  const homeFaqSchema = buildFaqSchema(ABOUT_FAQS.slice(0, 4))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      buildOrganizationSchema(siteUrl),
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        name: 'ThreadHome',
        url: siteUrl,
        publisher: {
          '@id': `${siteUrl}/#organization`,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${siteUrl}/search?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      ...(homeFaqSchema ? [homeFaqSchema] : []),
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <HomeClient
        initialCategories={normalizedCategories}
        initialCoupon={activeCoupon}
        initialReviews={initialReviews}
      />
    </>
  )
}

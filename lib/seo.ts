import type { Metadata } from 'next'
import type { StoreFaqItem } from './store-faqs'

export const SITE_NAME = 'ThreadHome'
export const DEFAULT_OG_IMAGE = 'https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006615/threadhomehero.webp'

export const CORE_KEYWORDS = [
  'ThreadHome',
  'home appliances India',
  'buy appliances online India',
  '4K smart TV India',
  'inverter refrigerator',
  'front load washing machine',
  'top load washing machine',
  'flagship consumer electronics',
  'free insured delivery appliances',
  '2-year appliance warranty',
]

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || 'https://threadhome.vercel.app'
  return raw.replace(/\/+$/, '')
}

/**
 * Safely serialize JSON-LD for inline <script type="application/ld+json"> tags.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export interface BuildPageMetadataOptions {
  title: string
  description: string
  canonical?: string
  keywords?: string[]
  image?: string
  type?: 'website' | 'article'
  noIndex?: boolean
  absoluteTitle?: boolean
}

/**
 * Build consistent Next.js Metadata across pages (canonical URL, Open Graph,
 * Twitter Card, keywords, and crawl directives).
 */
export function buildPageMetadata({
  title,
  description,
  canonical,
  keywords,
  image = DEFAULT_OG_IMAGE,
  type = 'website',
  noIndex = false,
  absoluteTitle = false,
}: BuildPageMetadataOptions): Metadata {
  const siteUrl = getSiteUrl()
  const resolvedImage = image.startsWith('http') ? image : `${siteUrl}${image}`

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    ...(canonical ? { alternates: { canonical } } : {}),
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
    openGraph: {
      title,
      description,
      type,
      locale: 'en_IN',
      siteName: SITE_NAME,
      ...(canonical ? { url: canonical } : {}),
      images: [
        {
          url: resolvedImage,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [resolvedImage],
    },
  }
}

export function buildOrganizationSchema(siteUrl: string) {
  return {
    '@type': 'Store',
    '@id': `${siteUrl}/#organization`,
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}/threadhome.svg`,
    image: DEFAULT_OG_IMAGE,
    description:
      'Curated flagship home appliances and consumer electronics across India with free insured express delivery, 7-day easy returns, and a complimentary 2-year warranty.',
    telephone: '+91-80-4123-8900',
    email: 'support@threadhome.in',
    priceRange: '₹₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '100 Feet Road, Indiranagar',
      addressLocality: 'Bengaluru',
      addressRegion: 'Karnataka',
      postalCode: '560038',
      addressCountry: 'IN',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '19:00',
      },
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'support@threadhome.in',
      telephone: '+91-80-4123-8900',
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy',
      applicableCountry: 'IN',
      returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
      merchantReturnDays: 7,
      returnMethod: 'https://schema.org/ReturnByMail',
      returnFees: 'https://schema.org/FreeReturn',
    },
  }
}

export interface BreadcrumbInput {
  name: string
  path: string
}

export function buildBreadcrumbSchema(siteUrl: string, items: BreadcrumbInput[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.path.startsWith('http') ? crumb.path : `${siteUrl}${crumb.path}`,
    })),
  }
}

export function buildFaqSchema(faqs: StoreFaqItem[]) {
  const validFaqs = faqs
    .map((faq) => ({
      question: faq.question?.trim(),
      answer: faq.answer?.trim(),
    }))
    .filter((faq): faq is StoreFaqItem => Boolean(faq.question && faq.answer))

  if (validFaqs.length === 0) return null

  return {
    '@type': 'FAQPage',
    mainEntity: validFaqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export interface CollectionItemInput {
  name: string
  url: string
}

export function buildCollectionPageSchema({
  siteUrl,
  name,
  description,
  path,
  items = [],
}: {
  siteUrl: string
  name: string
  description: string
  path: string
  items?: CollectionItemInput[]
}) {
  const fullUrl = path.startsWith('http') ? path : `${siteUrl}${path}`
  return {
    '@type': 'CollectionPage',
    name,
    description,
    url: fullUrl,
    isPartOf: {
      '@id': `${siteUrl}/#website`,
    },
    ...(items.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: items.length,
            itemListElement: items.slice(0, 30).map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: item.name,
              url: item.url.startsWith('http') ? item.url : `${siteUrl}${item.url}`,
            })),
          },
        }
      : {}),
  }
}

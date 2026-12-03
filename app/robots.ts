import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/seo'

const PRIVATE_PATHS = [
  '/studio',
  '/studio/',
  '/api/',
  '/auth/',
  '/cart',
  '/wishlist',
  '/orders',
  '/settings',
  '/checkout/',
  '/login',
  '/signup',
]

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl()

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/products/', '/categories/', '/brands/', '/about', '/directory', '/llms.txt'],
        disallow: PRIVATE_PATHS,
      },
      {
        userAgent: [
          'Googlebot',
          'Bingbot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'GPTBot',
          'PerplexityBot',
          'ClaudeBot',
          'Claude-Web',
          'Applebot-Extended',
          'Google-Extended',
        ],
        allow: ['/', '/products/', '/categories/', '/brands/', '/about', '/directory', '/llms.txt'],
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}

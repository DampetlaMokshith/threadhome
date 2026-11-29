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

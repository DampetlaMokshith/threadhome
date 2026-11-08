import { urlFor } from '@/sanity/lib/image'
import { SanityImageSource } from '@sanity/image-url/lib/types/types'

/**
 * Helper function to generate optimized Sanity image URLs
 * Handles HEIF and other formats by converting to web-friendly formats
 * IMPORTANT: Explicitly forces WebP format for HEIF compatibility
 */
export function getSanityImageUrl(
  source: SanityImageSource,
  options: {
    width?: number
    height?: number
    quality?: number
    fit?: 'clip' | 'crop' | 'fill' | 'fillmax' | 'max' | 'scale' | 'min'
  } = {}
): string {
  const { width = 1200, height, quality = 90, fit = 'crop' } = options

  try {
    // Build with explicit WebP format to ensure HEIF conversion
    let builder = urlFor(source)
      .width(width)
      .format('webp')  // Force WebP instead of auto for better HEIF support
      .quality(quality)

    if (height) {
      builder = builder.height(height)
    }

    if (fit === 'max' || fit === 'clip') {
      // Prevent @sanity/image-url from forcing a center crop rectangle when fit is max or clip
      builder = builder.fit(fit).ignoreImageParams()
    } else if (fit) {
      builder = builder.fit(fit)
    }

    const url = builder.url()
    return url
  } catch {
    return '/placeholder.png'
  }
}

/**
 * Get multiple sizes for responsive images
 */
export function getSanityImageSrcSet(
  source: SanityImageSource,
  widths: number[] = [640, 750, 828, 1080, 1200, 1920]
): string {
  try {
    return widths
      .map((width) => {
        const url = urlFor(source).width(width).auto('format').quality(85).url()
        return `${url} ${width}w`
      })
      .join(', ')
  } catch {
    return ''
  }
}

import crypto from 'crypto'

/**
 * Verify Shopify webhook HMAC signature
 * 
 * IMPORTANT: Uses SHOPIFY_WEBHOOK_SECRET (NOT the API secret)
 * The webhook secret is found in: Shopify Admin → Settings → Notifications → Webhooks
 * 
 * @param body - Raw request body as string
 * @param hmacHeader - HMAC signature from request header (x-shopify-hmac-sha256)
 * @returns boolean indicating if signature is valid
 */
export function verifyShopifyWebhook(body: string, hmacHeader: string): boolean {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET

  if (!secret || secret === 'YOUR_WEBHOOK_SIGNING_SECRET_HERE' || !hmacHeader) {
    return false
  }

  // Create HMAC hash using webhook secret
  const hash = crypto
    .createHmac('sha256', secret)
    .update(body, 'utf8')
    .digest('base64')

  const hashBuf = Buffer.from(hash, 'utf8')
  const headerBuf = Buffer.from(hmacHeader, 'utf8')

  if (hashBuf.length !== headerBuf.length) {
    return false
  }

  // Use timing-safe comparison to prevent timing attacks
  return crypto.timingSafeEqual(hashBuf, headerBuf)
}

/**
 * Get Shopify Admin API headers
 */
export function getShopifyHeaders(): HeadersInit {
  const accessToken = process.env.SHOPIFY_ADMIN_ACCESS_TOKEN

  if (!accessToken) {
    throw new Error('SHOPIFY_ADMIN_ACCESS_TOKEN is not defined')
  }

  return {
    'Content-Type': 'application/json',
    'X-Shopify-Access-Token': accessToken,
  }
}

/**
 * Get Shopify store domain
 */
export function getShopifyDomain(): string {
  const domain = process.env.SHOPIFY_STORE_DOMAIN

  if (!domain) {
    throw new Error('SHOPIFY_STORE_DOMAIN is not defined')
  }

  return domain.replace('http://', '').replace('https://', '')
}

/**
 * Build Shopify Admin API URL
 */
export function getShopifyAdminUrl(endpoint: string): string {
  const domain = getShopifyDomain()
  return `https://${domain}/admin/api/2024-01/${endpoint}`
}

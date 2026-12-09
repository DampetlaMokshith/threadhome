interface RateLimitEntry {
  count: number
  resetAt: number
}

const stores = new Map<string, Map<string, RateLimitEntry>>()

/**
 * In-memory sliding-window rate limiter per serverless instance.
 */
export function checkRateLimit(
  namespace: string,
  key: string,
  maxRequests: number,
  windowMs: number = 60_000
): boolean {
  let store = stores.get(namespace)
  if (!store) {
    store = new Map()
    stores.set(namespace, store)
  }

  const now = Date.now()
  if (store.size > 1500) {
    for (const [entryKey, entry] of store.entries()) {
      if (now >= entry.resetAt) store.delete(entryKey)
    }
  }

  const current = store.get(key)
  if (!current || now >= current.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }

  if (current.count >= maxRequests) {
    return false
  }

  current.count += 1
  return true
}

/**
 * Distributed sliding-window rate limiter backed by Upstash Redis REST when
 * UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN are configured, with
 * automatic fallback to per-instance in-memory rate limiting.
 */
export async function checkDistributedRateLimit(
  namespace: string,
  key: string,
  maxRequests: number,
  windowMs: number = 60_000
): Promise<boolean> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim()
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim()

  if (!redisUrl || !redisToken) {
    return checkRateLimit(namespace, key, maxRequests, windowMs)
  }

  const windowBucket = Math.floor(Date.now() / windowMs)
  const redisKey = `rl:${namespace}:${key}:${windowBucket}`
  const ttlSeconds = Math.max(1, Math.ceil(windowMs / 1000))

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 500)

    const response = await fetch(`${redisUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['EXPIRE', redisKey, ttlSeconds, 'NX'],
      ]),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout))

    if (!response.ok) {
      return checkRateLimit(namespace, key, maxRequests, windowMs)
    }

    const results = (await response.json()) as Array<{ result?: number }>
    const count = results?.[0]?.result
    if (typeof count === 'number') {
      return count <= maxRequests
    }
  } catch {
    // Fail open to local instance limiter if Redis REST is unreachable or slow
  }

  return checkRateLimit(namespace, key, maxRequests, windowMs)
}

export function getClientIp(request: Request): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  )
}

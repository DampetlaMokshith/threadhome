const CLIENT_CACHE_TTL_MS = 60_000
const responseCache = new Map<string, { data: unknown; expiresAt: number }>()
const inFlightRequests = new Map<string, Promise<unknown>>()

export async function fetchSanity<T>(
  query: string,
  params?: Record<string, unknown>
): Promise<T> {
  const serializedParams = params ? JSON.stringify(params) : ""
  const cacheKey = `${query}::${serializedParams}`

  const now = Date.now()
  const cached = responseCache.get(cacheKey)
  if (cached && cached.expiresAt > now) {
    return cached.data as T
  }

  const existingInFlight = inFlightRequests.get(cacheKey)
  if (existingInFlight) {
    return existingInFlight as Promise<T>
  }

  const requestPromise = (async () => {
    const searchParams = new URLSearchParams({ q: query })
    if (serializedParams) {
      searchParams.set("p", serializedParams)
    }
    const getUrl = `/api/sanity/query?${searchParams.toString()}`

    const response =
      getUrl.length <= 1800
        ? await fetch(getUrl, { method: "GET" })
        : await fetch("/api/sanity/query", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ query, params }),
          })

    if (!response.ok) {
      const message = await response.text().catch(() => "")
      const suffix = message ? `: ${message}` : ""
      throw new Error(`Sanity proxy failed (${response.status})${suffix}`)
    }

    const payload = (await response.json()) as { data: T }
    if (responseCache.size > 100) {
      const firstKey = responseCache.keys().next().value
      if (firstKey) responseCache.delete(firstKey)
    }
    responseCache.set(cacheKey, {
      data: payload.data,
      expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
    })
    return payload.data
  })()

  inFlightRequests.set(cacheKey, requestPromise)
  try {
    return (await requestPromise) as T
  } finally {
    inFlightRequests.delete(cacheKey)
  }
}

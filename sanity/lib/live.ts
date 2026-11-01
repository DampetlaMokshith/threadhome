// Querying with "sanityFetch" will keep content automatically updated
// Before using it, import and render "<SanityLive />" in your layout, see
// https://github.com/sanity-io/next-sanity#live-content-api for more information.
import { client } from './client'

export async function sanityFetch<T = unknown>({
  query,
  params = {},
}: {
  query: string
  params?: Record<string, unknown>
}): Promise<{ data: T }> {
  const data = await client.fetch<T>(query, params)
  return { data }
}

export function SanityLive(): null {
  return null
}

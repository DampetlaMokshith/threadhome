export async function fetchSanity<T>(
  query: string,
  params?: Record<string, unknown>
): Promise<T> {
  const response = await fetch("/api/sanity/query", {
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
  return payload.data
}

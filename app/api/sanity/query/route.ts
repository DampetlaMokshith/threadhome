import { NextRequest, NextResponse } from "next/server"
import { createClient } from "next-sanity"

import { apiVersion, dataset, projectId } from "@/sanity/env"
import { checkDistributedRateLimit, getClientIp } from "@/lib/rate-limit"

export const runtime = "nodejs"

const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  perspective: "published",
})

const BLOCKED_QUERY_PATTERN =
  /drafts\.|sanity\.\w+|\buserEmail\b|\bdiscountValue\b|\bdiscountType\b|\busageLimit\b|\b_type\s*(?:==|!=|in)\s*(?:\[[^\]]*)?["']?(?:coupon|review)["']?|["'](?:coupon|review)["']\s*(?:==|!=|in)\s*_type/i

const ALLOWED_TYPES_PATTERN = /_type\s*==\s*["'](?:productContent|brand|category|faq|shopifyProduct)["']/

function validateQuery(query: unknown, params: unknown): { ok: true; query: string; params: Record<string, unknown> } | { ok: false; status: number; error: string } {
  if (!query || typeof query !== "string" || query.length > 8000) {
    return { ok: false, status: 400, error: "Invalid query" }
  }

  if (BLOCKED_QUERY_PATTERN.test(query) || !ALLOWED_TYPES_PATTERN.test(query)) {
    return { ok: false, status: 403, error: "Query not permitted" }
  }

  const safeParams =
    params && typeof params === "object" && !Array.isArray(params)
      ? (params as Record<string, unknown>)
      : {}

  return { ok: true, query, params: safeParams }
}

type QueryBody = {
  query?: string
  params?: Record<string, unknown>
}

export async function GET(request: NextRequest) {
  if (!(await checkDistributedRateLimit("sanity-query", getClientIp(request), 90, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  }

  try {
    const rawQuery = request.nextUrl.searchParams.get("q")
    const rawParams = request.nextUrl.searchParams.get("p")
    let parsedParams: unknown = {}
    if (rawParams) {
      try {
        parsedParams = JSON.parse(rawParams)
      } catch {
        return NextResponse.json({ error: "Invalid params" }, { status: 400 })
      }
    }

    const validated = validateQuery(rawQuery, parsedParams)
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: validated.status })
    }

    const data = await client.fetch(validated.query, validated.params)
    return NextResponse.json(
      { data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    )
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Sanity proxy GET error:", error)
    }
    return NextResponse.json({ error: "Sanity request failed" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkDistributedRateLimit("sanity-query", getClientIp(request), 90, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  }

  try {
    const body = (await request.json().catch(() => null)) as QueryBody | null
    const validated = validateQuery(body?.query, body?.params)
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: validated.status })
    }

    const data = await client.fetch(validated.query, validated.params)
    return NextResponse.json({ data })
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Sanity proxy error:", error)
    }
    return NextResponse.json({ error: "Sanity request failed" }, { status: 500 })
  }
}

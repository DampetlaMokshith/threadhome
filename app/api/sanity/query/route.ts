import { NextResponse } from "next/server"
import { createClient } from "next-sanity"

import { apiVersion, dataset, projectId } from "@/sanity/env"

export const runtime = "nodejs"

const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
  perspective: "published",
})

const BLOCKED_QUERY_PATTERN =
  /drafts\.|sanity\.\w+|\buserEmail\b|\b_type\s*(?:==|!=|in)\s*(?:\[[^\]]*)?["']?(?:coupon|review)["']?|["'](?:coupon|review)["']\s*(?:==|!=|in)\s*_type/i

type QueryBody = {
  query?: string
  params?: Record<string, unknown>
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as QueryBody | null

    if (!body?.query || typeof body.query !== "string" || body.query.length > 8000) {
      return NextResponse.json({ error: "Invalid query" }, { status: 400 })
    }

    if (BLOCKED_QUERY_PATTERN.test(body.query)) {
      return NextResponse.json({ error: "Query not permitted" }, { status: 403 })
    }

    const params =
      body.params && typeof body.params === "object" && !Array.isArray(body.params)
        ? body.params
        : {}

    const data = await client.fetch(body.query, params)
    return NextResponse.json({ data })
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.error("Sanity proxy error:", error)
    }
    return NextResponse.json(
      { error: "Sanity request failed" },
      { status: 500 }
    )
  }
}

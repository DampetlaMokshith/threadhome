import { NextResponse } from "next/server"
import { createClient } from "next-sanity"

import { apiVersion, dataset, projectId } from "@/sanity/env"

export const runtime = "nodejs"

const client = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  token: process.env.SANITY_API_WRITE_TOKEN,
})

type QueryBody = {
  query?: string
  params?: Record<string, unknown>
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as QueryBody

    if (!body.query || typeof body.query !== "string") {
      return NextResponse.json({ error: "Missing query" }, { status: 400 })
    }

    const data = await client.fetch(body.query, body.params ?? {})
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

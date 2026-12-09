import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSanityClient } from '@sanity/client'
import { createClient as createSupabaseServerClient } from '@/lib/supabase/server'

const sanityReadClient = createSanityClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: '2024-01-01',
  useCdn: false,
})

/**
 * Returns the IDs of reviews on a given product authored by the signed-in user.
 * Keeps `app/products/[slug]/page.tsx` free of `cookies()` so Edge ISR stays active,
 * without ever exposing reviewer email addresses to the client.
 */
export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get('productId')?.trim()
  if (!productId) {
    return NextResponse.json({ ownedReviewIds: [] }, { status: 400 })
  }

  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user?.email) {
      return NextResponse.json(
        { ownedReviewIds: [] },
        { headers: { 'Cache-Control': 'private, no-store' } }
      )
    }

    const ownedDocs = await sanityReadClient.fetch<Array<{ _id: string }>>(
      `*[_type == "review" && productContent._ref == $productId && lower(userEmail) == lower($email)]{ _id }`,
      { productId, email: user.email }
    )

    return NextResponse.json(
      { ownedReviewIds: (ownedDocs ?? []).map((d) => d._id) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch {
    return NextResponse.json(
      { ownedReviewIds: [] },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  }
}

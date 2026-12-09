import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { createClient as createSanityClient } from '@sanity/client'
import { createClient as createSupabaseServerClient } from '@/lib/supabase/server'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

// ─── Sanity write client (server-only) ────────────────────────────────────────
const sanityWriteClient = createSanityClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: '2024-01-01',
  token: process.env.SANITY_API_WRITE_TOKEN!,
  useCdn: false,
})

// ─── Helper: recalculate and sync averageRating + totalReviews to Sanity ──────
// Called after every create and delete so product cards on listing pages stay
// in sync with the live review documents (no manual CMS update needed).
async function syncProductRatingStats(productContentId: string) {
  const reviews = await sanityWriteClient.fetch<Array<{ rating: number }>>(
    `*[_type == "review" && productContent._ref == $id]{ rating }`,
    { id: productContentId }
  )

  const totalReviews = reviews.length
  const averageRating =
    totalReviews > 0
      ? Math.round(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10
        ) / 10 // rounds to 1 decimal place: e.g. 4.1666 → 4.2
      : 0

  await sanityWriteClient
    .patch(productContentId)
    .set({ averageRating, totalReviews })
    .commit()
}

export async function DELETE(request: NextRequest) {
  if (!checkRateLimit('reviews-delete-ip', getClientIp(request), 20)) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again shortly.' },
      { status: 429 }
    )
  }

  try {
    // ─── Step 1: Auth — verify session server-side ────────────────────────────
    // Email is read from the verified Supabase session cookie.
    // The client CANNOT spoof this — even with DevTools or curl.
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user?.email) {
      return NextResponse.json(
        { error: 'You must be signed in to delete a review' },
        { status: 401 }
      )
    }

    const verifiedEmail = user.email // ← From session, never from request body

    // ─── Step 2: Parse body ───────────────────────────────────────────────────
    const body = await request.json()
    const { reviewId } = body

    if (!reviewId || typeof reviewId !== 'string') {
      return NextResponse.json(
        { error: 'reviewId is required' },
        { status: 400 }
      )
    }

    // ─── Step 3: Fetch the review — verify ownership server-side ─────────────
    // We use the session email (verifiedEmail) for the ownership check,
    // NOT any email passed in the request body.
    const review = await sanityWriteClient.fetch<{
      _id: string
      userEmail: string
      productContent: { _ref: string }
      productSlug?: string | null
    } | null>(
      `*[_type == "review" && _id == $reviewId][0]{
        _id,
        userEmail,
        productContent { _ref },
        "productSlug": productContent->slug.current
      }`,
      { reviewId }
    )

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      )
    }

    // ─── Step 4: Authorisation check ─────────────────────────────────────────
    if (review.userEmail?.toLowerCase() !== verifiedEmail.toLowerCase()) {
      return NextResponse.json(
        { error: 'You are not authorised to delete this review' },
        { status: 403 }
      )
    }

    const productContentId = review.productContent._ref

    // ─── Step 5: Delete the review ────────────────────────────────────────────
    await sanityWriteClient.delete(reviewId)

    // ─── Step 6: Sync averageRating + totalReviews & revalidate routes ────────
    await syncProductRatingStats(productContentId)
    revalidatePath('/products')
    if (review.productSlug) {
      revalidatePath(`/products/${review.productSlug}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[/api/reviews/delete] Unhandled error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}

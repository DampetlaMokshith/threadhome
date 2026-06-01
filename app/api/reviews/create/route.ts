import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSanityClient } from '@sanity/client'
import { createClient as createSupabaseServerClient } from '@/lib/supabase/server'

// ─── Constants ────────────────────────────────────────────────────────────────
const MAX_IMAGES = 5
const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

// ─── Sanity write client (server-only — token never exposed to browser) ───────
const sanityWriteClient = createSanityClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: '2024-01-01',
  token: process.env.SANITY_API_WRITE_TOKEN!,
  useCdn: false,
})

// ─── Sanity read client (no write token — only used for duplicate check) ──────
// Separate client so we never accidentally write with read operations
const sanityReadClient = createSanityClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: '2024-01-01',
  useCdn: false, // false = always latest data, no CDN cache delay
})

// ─── Helper: recalculate and sync averageRating + totalReviews to Sanity ──────
// Called after every create so product cards on listing pages stay in sync
// with the live review documents (no manual CMS update needed).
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
        ) / 10
      : 0
  await sanityWriteClient
    .patch(productContentId)
    .set({ averageRating, totalReviews })
    .commit()
}

// ─── Helper: upload a single image to Sanity ──────────────────────────────────
async function uploadImageToSanity(image: File) {
  const buffer = await image.arrayBuffer()
  const result = await sanityWriteClient.assets.upload(
    'image',
    Buffer.from(buffer),
    { filename: image.name, contentType: image.type }
  )
  return {
    _type: 'image' as const,
    asset: { _type: 'reference' as const, _ref: result._id },
  }
}

export async function POST(request: NextRequest) {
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
        { error: 'You must be signed in to submit a review' },
        { status: 401 }
      )
    }

    const verifiedEmail = user.email // ← Only source of truth for identity

    // ─── Step 2: Parse form data ──────────────────────────────────────────────
    const formData = await request.formData()

    const productId  = formData.get('productId')  as string | null
    const userName   = (formData.get('userName')  as string | null)?.trim()
    const ratingRaw  = formData.get('rating')     as string | null
    const title      = (formData.get('title')     as string | null)?.trim()
    const comment    = (formData.get('comment')   as string | null)?.trim()
    const isVerifiedPurchase = formData.get('isVerifiedPurchase') === 'true'
    const images     = formData.getAll('images')  as File[]

    // ─── Step 3: Input validation ─────────────────────────────────────────────
    if (!productId || !userName || !ratingRaw || !title || !comment) {
      return NextResponse.json(
        { error: 'Missing required fields: productId, userName, rating, title, comment' },
        { status: 400 }
      )
    }

    const rating = parseInt(ratingRaw, 10)

    if (isNaN(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be a whole number between 1 and 5' },
        { status: 400 }
      )
    }

    if (comment.length < 10 || comment.length > 1000) {
      return NextResponse.json(
        { error: 'Review comment must be between 10 and 1000 characters' },
        { status: 400 }
      )
    }

    if (title.length < 3 || title.length > 100) {
      return NextResponse.json(
        { error: 'Review title must be between 3 and 100 characters' },
        { status: 400 }
      )
    }

    // ─── Step 4: Image validation (before any upload attempt) ─────────────────
    const validImages = images.filter((img) => img.size > 0)

    if (validImages.length > MAX_IMAGES) {
      return NextResponse.json(
        { error: `You can upload a maximum of ${MAX_IMAGES} images` },
        { status: 400 }
      )
    }

    for (const image of validImages) {
      if (image.size > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: `Image "${image.name}" exceeds the 5 MB size limit` },
          { status: 400 }
        )
      }
      if (!ALLOWED_MIME_TYPES.has(image.type)) {
        return NextResponse.json(
          { error: `Image "${image.name}" has an unsupported format. Use JPG, PNG, WebP, or GIF.` },
          { status: 400 }
        )
      }
    }

    // ─── Step 5: Duplicate check — server-side, cannot be bypassed ────────────
    // Runs a lean GROQ projection that only fetches _id (no wasted bandwidth).
    // Uses $params to prevent GROQ injection.
    const existingReview = await sanityReadClient.fetch<{ _id: string } | null>(
      `*[_type == "review" && productContent._ref == $productId && userEmail == $email][0]{ _id }`,
      { productId, email: verifiedEmail }
    )

    if (existingReview) {
      return NextResponse.json(
        { error: 'You have already submitted a review for this product' },
        { status: 409 } // 409 Conflict = semantically correct for duplicate resource
      )
    }

    // ─── Step 6: Upload images in parallel ────────────────────────────────────
    // Promise.all uploads all images concurrently instead of one-by-one,
    // making this significantly faster when multiple images are attached.
    const uploadedImages = validImages.length > 0
      ? await Promise.all(validImages.map(uploadImageToSanity))
      : []

    // ─── Step 7: Create review document in Sanity ─────────────────────────────
    // userEmail is ALWAYS taken from verifiedEmail (the session).
    // The client never controls who "submits" the review.
    const review = await sanityWriteClient.create({
      _type: 'review',
      productContent: {
        _type: 'reference',
        _ref: productId,
      },
      userName,
      userEmail: verifiedEmail, // ← From Supabase session, never from request body
      rating,
      title,
      comment,
      reviewImages: uploadedImages,
      isVerifiedPurchase,
      helpfulCount: 0,
      reviewDate: new Date().toISOString(),
    })

    // ─── Step 6: Sync averageRating + totalReviews to productContent ──────────
    // After creation the counts change. We patch them immediately so product
    // cards on /products and category/brand pages reflect the new stats.
    await syncProductRatingStats(productId)

    return NextResponse.json(
      { success: true, reviewId: review._id },
      { status: 201 } // 201 Created is correct for a newly created resource
    )
  } catch (error) {
    console.error('[/api/reviews/create] Unhandled error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}

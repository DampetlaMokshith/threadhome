'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getLoginUrl } from '@/lib/auth-redirect'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import HoldButton from '@/components/HoldButton'
import { ThreeDButton } from '@/components/ui/3d-button'
import {
  Delete02Icon,
  Cancel01Icon,
  CheckmarkCircle02Icon,
  StarIcon,
  CheckmarkBadge01Icon,
} from '@hugeicons/core-free-icons'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import { StickyTabs } from './sticky-tabs'
import MediaBetweenText from '@/components/fancy/blocks/media-between-text'
import Rating04 from '@/components/shadcn-space/rating/rating-04'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Connect } from '@/components/support/connect'
import { Book } from '@/components/support/book'
import { WriteReviewDialog } from './write-review-dialog'
import { Button } from '@/components/ui/button'
import { TextMorph } from '@/components/ui/text-morph'
import { useWishlist } from '@/components/wishlist/wishlist-context'
import { getLenisInstance } from '@/components/smooth-scroll-provider'
import { toast } from 'sonner'

interface ProductData {
  _id: string
  title: string
  averageRating: number
  totalReviews: number
  brand?: {
    name: string
    logo?: {
      asset?: {
        _ref: string
      }
      alt?: string
    }
  }
  features?: Array<{
    title: string
    description: string
    icon?: string
    image?: {
      asset?: {
        _ref: string
      }
      alt?: string
    }
  }>
  specifications?: Array<{
    category?: string
    specs: Array<{
      label: string
      value: string
    }>
    image?: {
      asset?: {
        _ref: string
      }
      alt?: string
    }
  }>
  reviews?: Array<{
    _id: string
    _key: string
    userName: string
    userAvatar?: string | null
    isOwner?: boolean
    rating: number
    title: string
    description: string
    verifiedPurchase?: boolean
    reviewDate: string
    images?: Array<{
      asset?: {
        _ref: string
      }
      alt?: string
    }>
  }>
  faqs?: Array<{
    question: string
    answer: string
  }>
  catalogUrl?: string
}

interface ProductSectionsProps {
  product: ProductData
  productImage: string
}

interface ReviewsHeroCardProps {
  hasSubmittedReview: boolean
  onWriteReview: () => void
}

function ReviewerAvatar({
  name,
  avatarUrl,
  verifiedPurchase,
}: {
  name: string
  avatarUrl?: string | null
  verifiedPurchase?: boolean
}) {
  const [imgFailed, setImgFailed] = useState(false)
  useEffect(() => {
    setImgFailed(false)
  }, [avatarUrl])
  const initials = useMemo(() => {
    const parts = name.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return '?'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }, [name])

  const avatarCircle =
    avatarUrl && !imgFailed ? (
      <div className="relative size-full rounded-full overflow-hidden ring-1 ring-black/[0.08] bg-neutral-100">
        <Image
          src={avatarUrl}
          alt={name}
          fill
          sizes="36px"
          referrerPolicy="no-referrer"
          className="object-cover"
          onError={() => setImgFailed(true)}
        />
      </div>
    ) : (
      <div
        aria-hidden="true"
        className="size-full rounded-full bg-neutral-900 text-white text-xs font-medium flex items-center justify-center ring-1 ring-black/[0.08]"
      >
        {initials}
      </div>
    )

  return (
    <div className="relative size-9 shrink-0">
      {avatarCircle}
      {verifiedPurchase && (
        <span
          aria-label="Verified purchase"
          title="Verified purchase"
          className="absolute right-0 bottom-0 size-3.5 flex items-center justify-center rounded-full bg-white"
        >
          <HugeiconsIcon
            icon={CheckmarkBadge01Icon}
            className="size-full fill-blue-500 text-white [&_path:first-child]:stroke-blue-500 [&_path:last-child]:fill-none [&_path:last-child]:stroke-white"
          />
        </span>
      )}
    </div>
  )
}

function ReviewsHeroCard({
  hasSubmittedReview,
  onWriteReview,
}: ReviewsHeroCardProps) {
  return (
    <div className="relative w-full lg:max-w-[440px] xl:max-w-[520px] h-[230px] sm:h-[260px] md:h-[285px] lg:h-[290px] overflow-hidden rounded-2xl p-4 sm:p-6 flex flex-col justify-end">
      <Image
        src="/reviews.webp"
        alt=""
        width={1487}
        height={1058}
        sizes="(max-width: 1024px) 100vw, (max-width: 1280px) 440px, 520px"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none"
      />

      <div className="relative z-10 w-full pb-1">
        <ThreeDButton
          onClick={onWriteReview}
          disabled={hasSubmittedReview}
          label={hasSubmittedReview ? 'SUBMITTED THE REVIEW' : 'WRITE A REVIEW'}
          hoverLabel={hasSubmittedReview ? 'SUBMITTED THE REVIEW' : 'ADD YOUR REVIEW'}
          showArrow={!hasSubmittedReview}
          leadingIcon={
            hasSubmittedReview ? (
              <HugeiconsIcon
                icon={CheckmarkCircle02Icon}
                className="size-4 text-emerald-400 shrink-0"
                aria-hidden
              />
            ) : undefined
          }
        />
      </div>
    </div>
  )
}

export function ProductSections({ product, productImage }: ProductSectionsProps) {
  const router = useRouter()
  const hasFeatures = Boolean(product.features && product.features.length > 0)
  const hasSpecs = Boolean(product.specifications && product.specifications.length > 0)
  const hasFaqs = Boolean(product.faqs && product.faqs.some(faq => faq?.question?.trim() && faq?.answer?.trim()))

  const initialTab = hasFeatures ? 'features' : hasSpecs ? 'specs' : 'reviews'
  const [activeTab, setActiveTab] = useState(initialTab)
  const [writeReviewOpen, setWriteReviewOpen] = useState(false)
  const { user } = useWishlist()
  const [ownedReviewIds, setOwnedReviewIds] = useState<Set<string>>(() => new Set())
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [reviewToDelete, setReviewToDelete] = useState<string | null>(null)
  const [selectedReview, setSelectedReview] = useState<
    NonNullable<ProductData['reviews']>[number] | null
  >(null)
  const activeTabRef = useRef(activeTab)
  const isClickScrollingRef = useRef(false)
  const clickScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const setActiveTabIfChanged = useCallback((tabId: string) => {
    if (activeTabRef.current !== tabId) {
      activeTabRef.current = tabId
      setActiveTab(tabId)
    }
  }, [])

  // Fetch user's own review IDs client-side only when signed in (preserves PDP Edge ISR)
  useEffect(() => {
    let active = true
    if (!user?.id) {
      setOwnedReviewIds(new Set())
      return
    }

    fetch(`/api/reviews/ownership?productId=${encodeURIComponent(product._id)}`)
      .then((res) => (res.ok ? res.json() : { ownedReviewIds: [] }))
      .then((data: { ownedReviewIds?: string[] }) => {
        if (active && Array.isArray(data.ownedReviewIds)) {
          setOwnedReviewIds(new Set(data.ownedReviewIds))
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [user?.id, product._id, product.reviews?.length])

  const reviewsScrollRef = useRef<HTMLDivElement>(null)
  const [reviewsEdges, setReviewsEdges] = useState({
    canScrollLeft: false,
    canScrollRight: (product.reviews?.length ?? 0) > 2,
  })

  const updateReviewsEdges = useCallback(() => {
    const el = reviewsScrollRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setReviewsEdges({
      canScrollLeft: scrollLeft > 4,
      canScrollRight: scrollLeft + clientWidth < scrollWidth - 4,
    })
  }, [])

  useEffect(() => {
    updateReviewsEdges()
    window.addEventListener('resize', updateReviewsEdges)
    return () => window.removeEventListener('resize', updateReviewsEdges)
  }, [updateReviewsEdges, product.reviews?.length])

  const handleWriteReview = () => {
    if (!user) {
      toast.error('Please log in to write a review', {
        description: 'You need to be logged in to submit a review.',
        action: {
          label: 'Login',
          onClick: () => router.push(getLoginUrl()),
        },
      })
      return
    }

    // Check if user has already reviewed this product (computed server-side without exposing emails)
    const hasReviewed = product.reviews && product.reviews.some(
      review => review.isOwner || ownedReviewIds.has(review._id)
    )

    if (hasReviewed) {
      toast.info('You have already submitted a review for this product')
      return
    }

    setWriteReviewOpen(true)
  }

  const handleDeleteReviewClick = (reviewId: string) => {
    if (!user) {
      toast.error('Please log in to delete reviews', {
        action: {
          label: 'Login',
          onClick: () => router.push(getLoginUrl()),
        },
      })
      return
    }
    setReviewToDelete(reviewId)
    setDeleteConfirmOpen(true)
  }

  const handleDeleteReview = async () => {
    if (!reviewToDelete) return

    setDeletingReviewId(reviewToDelete)

    setDeleteConfirmOpen(false)

    try {
      const response = await fetch('/api/reviews/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewId: reviewToDelete,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete review')
      }

      toast.success('Review removed successfully')
      setOwnedReviewIds((prev) => {
        const next = new Set(prev)
        next.delete(reviewToDelete)
        return next
      })
      router.refresh()
    } catch (error) {
      if (process.env.NODE_ENV === 'development') console.error('Error deleting review:', error)
      toast.error('Failed to delete review', {
        description: error instanceof Error ? error.message : 'Please try again later.',
      })
    } finally {
      setDeletingReviewId(null)
      setReviewToDelete(null)
    }
  }

  const getUserName = () => {
    if (!user) return ''
    return user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.user_metadata?.first_name ||
      user.email?.split('@')[0] ||
      'User'
  }

  // Build tabs array based on available content
  const tabs = useMemo(() => {
    const tabsList: Array<{ id: string; label: string }> = []
    if (hasFeatures) {
      tabsList.push({ id: 'features', label: 'Features' })
    }
    if (hasSpecs) {
      tabsList.push({ id: 'specs', label: 'Specifications' })
    }
    tabsList.push({ id: 'reviews', label: 'Reviews' })
    if (hasFaqs) {
      tabsList.push({ id: 'faqs', label: 'FAQs' })
    }
    tabsList.push({ id: 'support', label: 'Support' })
    return tabsList
  }, [hasFeatures, hasSpecs, hasFaqs])

  const ratingBreakdown = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: product.reviews?.filter((r) => r.rating === stars).length || 0,
      })),
    [product.reviews]
  )

  const hasSubmittedReview = Boolean(user && product.reviews?.some((r) => r.isOwner))

  // Sync activeTab if the current tab is not in the updated tabs list
  useEffect(() => {
    if (tabs.length > 0 && !tabs.some(tab => tab.id === activeTabRef.current)) {
      setActiveTabIfChanged(tabs[0].id)
    }
  }, [tabs, setActiveTabIfChanged])

  // Precision scroll spy: tracks the section currently crossing the viewing line below sticky headers
  useEffect(() => {
    if (tabs.length === 0) return

    let rafId: number | null = null

    const handleScroll = () => {
      if (isClickScrollingRef.current) return

      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null

        // If scrolled close to the bottom of the page, activate the last tab
        const isBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80
        if (isBottom) {
          setActiveTabIfChanged(tabs[tabs.length - 1].id)
          return
        }

        // Reading line: just below the fixed top navbar (~56px)
        const triggerLine = 96

        let currentTabId = tabs[0].id
        for (const tab of tabs) {
          const el = document.getElementById(tab.id)
          if (!el) continue
          const rect = el.getBoundingClientRect()
          // As user scrolls, whichever section has crossed the trigger line becomes active
          if (rect.top <= triggerLine) {
            currentTabId = tab.id
          }
        }

        setActiveTabIfChanged(currentTabId)
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      if (clickScrollTimeoutRef.current) clearTimeout(clickScrollTimeoutRef.current)
    }
  }, [tabs, setActiveTabIfChanged])

  const handleTabChange = (tabId: string) => {
    setActiveTabIfChanged(tabId)
    isClickScrollingRef.current = true
    if (clickScrollTimeoutRef.current) clearTimeout(clickScrollTimeoutRef.current)
    clickScrollTimeoutRef.current = setTimeout(() => {
      isClickScrollingRef.current = false
    }, 800)

    const element = document.getElementById(tabId)
    if (element) {
      let offset = 72
      if (typeof window !== 'undefined') {
        const navTotal = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-total-height')) || 56
        offset = navTotal + 16
      }
      const elementPosition = element.getBoundingClientRect().top + window.scrollY
      const targetTop = Math.max(0, elementPosition - offset)
      const lenis = getLenisInstance()
      if (lenis) {
        lenis.scrollTo(targetTop)
      } else {
        window.scrollTo({
          top: targetTop,
          behavior: 'smooth',
        })
      }
    }
  }

  return (
    <>
      {tabs.length > 0 && (
        <StickyTabs tabs={tabs} activeTab={activeTab} onTabChange={handleTabChange} />
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="space-y-10 sm:space-y-16 mt-6 sm:mt-8">
          {/* Features Section */}
          {product.features && product.features.length > 0 && (
            <section id="features" className="scroll-mt-[72px]">
              <h2 className="mb-6 sm:mb-8 text-2xl sm:text-3xl font-medium">Features</h2>
              <div className="space-y-8">
                {product.features.map((feature, index) => {
                  const imageUrl = feature.image?.asset ?
                    getSanityImageUrl(feature.image, { width: 1200, height: 500, fit: 'crop', quality: 85 }) : null;

                  return (
                    <div
                      key={index}
                      className="relative w-full h-[400px] md:h-[500px] overflow-hidden rounded-2xl"
                    >
                      {/* Feature Image */}
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={feature.title || `Feature ${index + 1}`}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                          <span className="text-gray-400">No image available</span>
                        </div>
                      )}

                      {/* Overlay Text — bottom-left on mobile, center-left on sm+ */}
                      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent">
                        <div className="flex items-end sm:items-center h-full px-4 sm:px-8 md:px-16 pb-6 sm:pb-0 max-w-2xl">
                          <div className="text-white">
                            <h3 className="type-h2 mb-2 sm:mb-4">
                              {feature.title}
                            </h3>
                            <p className="type-large-body">
                              {feature.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}            </div>
            </section>
          )}

          {/* Specifications Section */}
          {product.specifications && product.specifications.length > 0 && (
            <section id="specs" className="scroll-mt-[72px]">
              <h2 className="type-title mb-6 sm:mb-8">Specifications</h2>

              {/* Specification Image - from first specification with image */}
              {(() => {
                const specWithImage = product.specifications.find(s => s.image);
                const specImageUrl = specWithImage?.image?.asset ?
                  getSanityImageUrl(specWithImage.image, { width: 1200, height: 400, fit: 'max', quality: 85 }) : null;

                return specImageUrl ? (
                  <div className="relative w-full h-[300px] md:h-[400px] mb-8 overflow-hidden rounded-2xl border border-gray-100">
                    <Image
                      src={specImageUrl}
                      alt="Specifications"
                      fill
                      className="object-contain bg-white"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 1200px"
                    />
                  </div>
                ) : null;
              })()}

              <div className="space-y-8">
                {product.specifications.map((specGroup, groupIndex) => (
                  <div key={groupIndex}>
                    {specGroup.category && (
                      <h3 className="type-large-body mb-4">
                        {specGroup.category}
                      </h3>
                    )}
                    <div className="overflow-hidden border border-border rounded-xl">
                      <table className="w-full">
                        <tbody>
                          {specGroup.specs.map((spec, specIndex) => (
                            <tr
                              key={specIndex}
                              className={
                                specIndex % 2 === 0 ? 'bg-muted/50' : 'bg-card'
                              }
                            >
                              <td className="px-3 sm:px-6 py-3 sm:py-4 font-medium text-sm sm:text-base">
                                {spec.label}
                              </td>
                              <td className="px-3 sm:px-6 py-3 sm:py-4 text-muted-foreground text-sm sm:text-base">
                                {spec.value}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Reviews Section */}
          <section id="reviews" className="scroll-mt-[72px]">
            <h2 className="type-title mb-4 sm:mb-5">Reviews</h2>

            {product.reviews && product.reviews.length > 0 ? (
              <div className="space-y-8 sm:space-y-10">
                {/* Top Row: Left Scenic Card + Middle Vertical MediaBetweenText + Right Stacked Rating04 */}
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_88px_1fr] xl:grid-cols-[minmax(0,520px)_96px_1fr] gap-6 lg:gap-6 xl:gap-8 items-stretch lg:items-center">
                  {/* Left: Scenic Canyon Card + Write Review CTA */}
                  <ReviewsHeroCard
                    hasSubmittedReview={hasSubmittedReview}
                    onWriteReview={handleWriteReview}
                  />

                  {/* Middle: Vertical rotated "that's a nice () product!" divider on lg+ (horizontal click-to-open on mobile) */}
                  <div className="flex items-center justify-center min-h-[58px] lg:min-h-[290px] overflow-visible">
                    <div className="w-full sm:w-auto lg:rotate-90 flex items-center justify-center">
                      <MediaBetweenText
                        as="span"
                        firstText="'that's a nice ("
                        secondText=") product!'"
                        mediaUrl={productImage}
                        mediaType="image"
                        triggerType="hover"
                        toggleOnMobileClick
                        mediaContainerClassName="h-[58px] sm:h-[76px] max-w-[76px] sm:max-w-none overflow-hidden flex items-center justify-center"
                        mediaClassName="object-contain lg:-rotate-90"
                        className="w-full sm:w-auto justify-center cursor-pointer text-[20px] sm:text-[24px] lg:text-[24px] leading-tight tracking-tight text-[#ff5941] lowercase font-medium flex items-center whitespace-nowrap py-2 sm:py-0"
                        leftTextClassName=""
                        rightTextClassName=""
                        animationVariants={{
                          initial: { width: 0, opacity: 0 },
                          animate: {
                            width: '80px',
                            opacity: 1,
                            transition: { duration: 0.4, type: 'spring', bounce: 0 },
                          },
                        }}
                      />
                    </div>
                  </div>

                  {/* Right: Rating summary stacked above Rating bars */}
                  <div className="min-w-0 flex items-center justify-center">
                    <Rating04
                      breakdown={ratingBreakdown}
                      averageRating={product.averageRating}
                      totalReviews={product.totalReviews}
                      layout="stacked"
                      className="max-w-[470px] mx-auto w-full border-0 bg-transparent p-0 sm:p-0"
                    />
                  </div>
                </div>

                {/* Bottom Compact Individual Reviews (2-up horizontal scroll with progressive blur on mobile; grid on sm+) */}
                <div className="relative -mx-4 sm:mx-0">
                  <div
                    ref={reviewsScrollRef}
                    onScroll={updateReviewsEdges}
                    className="flex flex-nowrap gap-3 overflow-x-auto scrollbar-hide touch-pan-x snap-x snap-proximity px-4 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:gap-5 sm:overflow-visible"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  >
                    {product.reviews.map((review) => (
                      <div
                        key={review._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedReview(review)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setSelectedReview(review)
                          }
                        }}
                        aria-label={`Read full review by ${review.userName}`}
                        className="w-[calc(50%-6px)] shrink-0 snap-start sm:w-auto sm:shrink border border-gray-200 p-3 sm:p-3.5 bg-white shadow-sm hover:shadow-md hover:border-gray-300 transition-[box-shadow,border-color,transform] duration-150 active:scale-[0.99] flex flex-col justify-between rounded-xl text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20"
                      >
                      <div>
                        {/* Header: Reviewer Profile Circle, Single-Line Name, Stars, and Top-Right Delete */}
                        <div className="flex items-start justify-between gap-1.5 mb-2">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <ReviewerAvatar
                              name={review.userName}
                              avatarUrl={review.userAvatar}
                              verifiedPurchase={review.verifiedPurchase}
                            />
                            <div className="min-w-0 flex-1">
                              <span className="block font-medium text-sm text-neutral-950 truncate leading-tight">
                                {review.userName}
                              </span>
                              <div
                                className="flex items-center gap-0.5 mt-0.5"
                                role="img"
                                aria-label={`${review.rating} out of 5 stars`}
                              >
                                {Array.from({ length: 5 }, (_, i) => (
                                  <HugeiconsIcon
                                    key={i}
                                    icon={StarIcon}
                                    className={
                                      i < review.rating
                                        ? 'size-3 fill-[#f5b400] text-[#f5b400]'
                                        : 'size-3 fill-current text-muted-foreground/30'
                                    }
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Top-Right Delete Button (server-computed ownership, no email exposed) */}
                          {user && (review.isOwner || ownedReviewIds.has(review._id)) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteReviewClick(review._id);
                              }}
                              disabled={deletingReviewId === review._id}
                              aria-label="Delete review"
                              className="h-7 w-7 shrink-0 -mr-1 -mt-0.5 text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              {deletingReviewId === review._id ? (
                                <span className="text-xs">...</span>
                              ) : (
                                <HugeiconsIcon icon={Delete02Icon} className="w-3.5 h-3.5" />
                              )}
                            </Button>
                          )}
                        </div>

                        {review.title && (
                          <h4 className="font-medium text-sm text-neutral-950 truncate mb-0.5">
                            {review.title}
                          </h4>
                        )}

                        <p className="text-xs text-gray-700 line-clamp-2 mb-2">
                          {review.description}
                        </p>
                      </div>

                      {/* Bottom Row: Review Image Thumbnails (left) + Year & Date (bottom-right) */}
                      <div className="mt-auto pt-1 flex items-end justify-between gap-2">
                        {review.images && review.images.length > 0 ? (
                          <div className="flex gap-1.5 flex-wrap min-w-0">
                            {review.images.map((img, idx) => {
                              if (!img) return null;
                              try {
                                const imageUrl = getSanityImageUrl(img, {
                                  width: 100,
                                  height: 100,
                                  fit: 'crop',
                                  quality: 80,
                                });
                                return (
                                  <div
                                    key={idx}
                                    className="relative size-10 sm:size-11 rounded-lg overflow-hidden bg-[#f5f3f0] border border-black/[0.04]"
                                  >
                                    <Image
                                      src={imageUrl}
                                      alt={img.alt || 'Review image'}
                                      fill
                                      sizes="44px"
                                      className="object-cover"
                                    />
                                  </div>
                                );
                              } catch {
                                return null;
                              }
                            })}
                          </div>
                        ) : (
                          <span aria-hidden="true" />
                        )}

                        <div className="text-right shrink-0 leading-tight">
                          <div className="text-[11px] font-medium text-gray-700 tabular-nums">
                            {new Date(review.reviewDate).getFullYear()}
                          </div>
                          <div className="text-[10px] text-gray-500">
                            {new Date(review.reviewDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  </div>

                  {/* Mobile Progressive Blur at Left & Right Ends when 3+ reviews exist */}
                  {product.reviews.length >= 3 && (
                    <>
                      <div
                        aria-hidden="true"
                        className={`sm:hidden progressive-blur-scroll-left transition-opacity duration-200 ${
                          reviewsEdges.canScrollLeft ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <div />
                        <div />
                        <div />
                        <div />
                      </div>
                      <div
                        aria-hidden="true"
                        className={`sm:hidden progressive-blur-scroll-right transition-opacity duration-200 ${
                          reviewsEdges.canScrollRight ? 'opacity-100' : 'opacity-0'
                        }`}
                      >
                        <div />
                        <div />
                        <div />
                        <div />
                      </div>
                    </>
                  )}
                </div>
              </div>
            ) : (
              /* Empty State - No Reviews */
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,440px)_1fr] xl:grid-cols-[minmax(0,520px)_1fr] gap-6 sm:gap-8 lg:gap-10 items-stretch md:items-end">
                <ReviewsHeroCard
                  hasSubmittedReview={false}
                  onWriteReview={handleWriteReview}
                />

                {/* Right Side - Your Opinion Matters */}
                <div className="p-6 sm:p-10 flex flex-col items-center justify-center text-center">
                  <p className="text-3xl sm:text-4xl text-neutral-300 italic mb-3">
                    &ldquo;Your opinion matters.&rdquo;
                  </p>
                  <p className="text-sm sm:text-base text-neutral-400 uppercase tracking-[0.14em] font-medium">
                    BE THE FIRST TO REVIEW
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* FAQs Section */}
          {hasFaqs && (
            <section id="faqs" className="scroll-mt-[72px]">
              <div className="grid grid-cols-1 md:grid-cols-[0.42fr_0.58fr] lg:grid-cols-[0.4fr_0.6fr] divide-y md:divide-y-0 md:divide-x divide-black/[0.08]">
                {/* Left Column: Intro + Quick Support Link */}
                <div className="pb-6 md:pb-0 md:pr-8 lg:pr-10 flex flex-col justify-start">
                  <h2 className="type-title text-foreground">FAQs</h2>
                  <span className="block text-base sm:text-lg text-muted-foreground mt-1.5">
                    Your questions answered
                  </span>
                  <span className="block text-sm text-muted-foreground mt-6 sm:mt-8 leading-relaxed">
                    Discover quick and comprehensive answers to common questions about our platform, services, and features.
                  </span>
                </div>

                {/* Right Column: Ordered FAQ Accordion List */}
                <div className="pt-4 md:pt-0 md:pl-8 lg:pl-10">
                  <Accordion type="single" collapsible className="w-full">
                    {product.faqs
                      ?.filter((faq) => faq && faq.question && faq.answer)
                      .map((faq, index) => (
                        <AccordionItem
                          key={index}
                          value={`item-${index}`}
                          className="border border-transparent border-b-black/[0.08] last:border-b-transparent [&:has(+[data-state=open])]:border-b-transparent px-3.5 sm:px-4 rounded-xl data-[state=open]:border-black/[0.08] data-[state=open]:bg-white data-[state=open]:shadow-2xs transition-[background-color,border-color,box-shadow] duration-200"
                        >
                          <AccordionTrigger className="py-4 text-left text-[15px] sm:text-base font-medium text-foreground hover:no-underline cursor-pointer">
                            {faq.question}
                          </AccordionTrigger>
                          <AccordionContent className="text-sm text-muted-foreground leading-relaxed pt-0 pb-4">
                            {faq.answer}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                  </Accordion>
                </div>
              </div>
            </section>
          )}

          {/* Support Section */}
          <section id="support" className="scroll-mt-[72px]">
            <h2 className="mb-6 sm:mb-8 text-2xl sm:text-3xl font-medium">Support</h2>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Side - Worldwide Assistance & Dither Map */}
              <div className="lg:col-span-7 xl:col-span-8 w-full">
                <Connect
                  mobileBook={
                    <Book
                      title="Product Manual & Documentation"
                      variant="simple"
                      width={{ sm: 175, md: 210, lg: 250 }}
                      textured
                      catalogUrl={product.catalogUrl}
                      brandLogo={product.brand?.logo ? getSanityImageUrl(product.brand.logo, { width: 300, fit: 'max', quality: 90 }) : undefined}
                    />
                  }
                />
              </div>

              {/* Right Side - Book Component (Desktop) */}
              <div className="hidden lg:flex lg:col-span-5 xl:col-span-4 items-center justify-center lg:justify-end pt-1 pb-2 lg:pb-0 lg:pt-14 xl:pt-16">
                <Book
                  title="Product Manual & Documentation"
                  variant="simple"
                  width={{ sm: 175, md: 220, lg: 250 }}
                  textured
                  catalogUrl={product.catalogUrl}
                  brandLogo={product.brand?.logo ? getSanityImageUrl(product.brand.logo, { width: 300, fit: 'max', quality: 90 }) : undefined}
                />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Write Review Dialog */}
      {user && (
        <WriteReviewDialog
          open={writeReviewOpen}
          onOpenChange={setWriteReviewOpen}
          productId={product._id}
          productTitle={product.title}
          userName={getUserName()}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left font-medium tracking-tight text-neutral-900">
              Delete this review?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-left text-sm text-neutral-500">
              This action cannot be undone. This will permanently delete your review.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
            <AlertDialogCancel
              disabled={deletingReviewId === reviewToDelete}
              className="w-full rounded-[14px] border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 font-medium h-11 text-[15px] transition-colors cursor-pointer"
            >
              Cancel
            </AlertDialogCancel>
            <HoldButton
              doneLabel="Deleted"
              backgroundColor="#27272a"
              fillColor="#ef4444"
              textColor="#f5f5f5"
              fillTextColor="#ffffff"
              size="md"
              radius={14}
              fillDirection="right"
              holdTime={2000}
              releaseTime={200}
              pressScale={0.97}
              wave
              waveAmplitude={6}
              glow
              resetAfter={1200}
              disabled={!reviewToDelete || deletingReviewId === reviewToDelete}
              icon={<HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />}
              doneIcon={<HugeiconsIcon icon={Delete02Icon} className="h-4 w-4" />}
              onHold={() => {
                setTimeout(() => {
                  handleDeleteReview()
                }, 350)
              }}
              onTap={() => {
                toast.info('Press and hold to delete review')
              }}
              className="w-full"
            >
              Hold to delete
            </HoldButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Medium Review Detail Dialog (full review text + full images) */}
      <Dialog
        open={!!selectedReview}
        onOpenChange={(open) => {
          if (!open) setSelectedReview(null)
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-[calc(100%-2rem)] max-w-lg sm:max-w-xl max-h-[85vh] overflow-y-auto scrollbar-none p-5 sm:p-6 rounded-2xl bg-white border border-gray-200 shadow-lg"
        >
          <DialogTitle className="sr-only">
            {selectedReview ? `Review by ${selectedReview.userName}` : 'Customer Review'}
          </DialogTitle>

          {selectedReview && (
            <div className="flex flex-col">
              {/* Header: Reviewer Profile Circle, Name, Stars + Date/Year + Close */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <ReviewerAvatar
                    name={selectedReview.userName}
                    avatarUrl={selectedReview.userAvatar}
                    verifiedPurchase={selectedReview.verifiedPurchase}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="block font-medium text-[15px] sm:text-base text-neutral-950 break-words leading-tight">
                      {selectedReview.userName}
                    </span>
                    <div
                      className="flex items-center gap-0.5 mt-1"
                      role="img"
                      aria-label={`${selectedReview.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }, (_, i) => (
                        <HugeiconsIcon
                          key={i}
                          icon={StarIcon}
                          className={
                            i < selectedReview.rating
                              ? 'size-3.5 fill-[#f5b400] text-[#f5b400]'
                              : 'size-3.5 fill-current text-muted-foreground/30'
                          }
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-medium text-gray-700 tabular-nums">
                      {new Date(selectedReview.reviewDate).getFullYear()}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {new Date(selectedReview.reviewDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedReview(null)}
                    aria-label="Close review dialog"
                    className="size-8 rounded-full bg-[#f5f3f0] text-neutral-700 hover:bg-[#eae7e1] hover:text-neutral-950 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
                  </button>
                </div>
              </div>

              {selectedReview.title && (
                <h4 className="font-medium text-base text-neutral-950 mb-2 leading-snug">
                  {selectedReview.title}
                </h4>
              )}

              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">
                {selectedReview.description}
              </p>

              {/* Full Review Images */}
              {selectedReview.images && selectedReview.images.length > 0 && (
                <div
                  className={
                    selectedReview.images.length === 1
                      ? 'mt-4 grid grid-cols-1 gap-3'
                      : 'mt-4 grid grid-cols-2 gap-2.5 sm:gap-3'
                  }
                >
                  {selectedReview.images.map((img, idx) => {
                    if (!img) return null
                    try {
                      const fullImageUrl = getSanityImageUrl(img, {
                        width: 1200,
                        height: 1200,
                        fit: 'max',
                        quality: 90,
                      })
                      return (
                        <div
                          key={idx}
                          className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#f5f3f0] border border-black/[0.06]"
                        >
                          <Image
                            src={fullImageUrl}
                            alt={img.alt || 'Review image'}
                            fill
                            sizes="(max-width: 640px) 90vw, 520px"
                            className="object-contain p-2"
                          />
                        </div>
                      )
                    } catch {
                      return null
                    }
                  })}
                </div>
              )}

              {/* Owner Delete Action */}
              {user && (selectedReview.isOwner || ownedReviewIds.has(selectedReview._id)) && (
                <div className="mt-4 pt-3 border-t border-black/[0.06] flex justify-end">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const reviewId = selectedReview._id
                      setSelectedReview(null)
                      handleDeleteReviewClick(reviewId)
                    }}
                    disabled={deletingReviewId === selectedReview._id}
                    aria-label="Delete review"
                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <HugeiconsIcon icon={Delete02Icon} className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

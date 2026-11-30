'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { getLoginUrl } from '@/lib/auth-redirect'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { Delete02Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { getSanityImageUrl } from '@/lib/sanity-image-helper'
import { StickyTabs } from './sticky-tabs'
import MediaBetweenText from '@/components/fancy/blocks/media-between-text'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  AlertDialog,
  AlertDialogAction,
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
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { User } from '@supabase/supabase-js'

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

export function ProductSections({ product, productImage }: ProductSectionsProps) {
  const router = useRouter()
  const hasFeatures = Boolean(product.features && product.features.length > 0)
  const hasSpecs = Boolean(product.specifications && product.specifications.length > 0)
  const hasFaqs = Boolean(product.faqs && product.faqs.some(faq => faq?.question?.trim() && faq?.answer?.trim()))

  const initialTab = hasFeatures ? 'features' : hasSpecs ? 'specs' : 'reviews'
  const [activeTab, setActiveTab] = useState(initialTab)
  const [writeReviewOpen, setWriteReviewOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [reviewToDelete, setReviewToDelete] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const activeTabRef = useRef(activeTab)
  const isClickScrollingRef = useRef(false)
  const clickScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const supabase = createClient()

  const setActiveTabIfChanged = useCallback((tabId: string) => {
    if (activeTabRef.current !== tabId) {
      activeTabRef.current = tabId
      setActiveTab(tabId)
    }
  }, [])

  // Check for user session and sync server-computed review ownership when auth state changes
  useEffect(() => {
    let currentUserId: string | null = null
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      currentUserId = user?.id ?? null
      setUser(user)
    }
    getUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user?.id ?? null
      setUser(session?.user ?? null)
      if (nextUserId !== currentUserId) {
        currentUserId = nextUserId
        router.refresh()
      }
    })

    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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
      review => review.isOwner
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
      router.refresh()
    } catch (error) {
      console.error('Error deleting review:', error)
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

        // Reading line: just below the stacked navbar and tabs (navTotal 56 + tabs 48 = 104px)
        const triggerLine = 136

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
      let offset = 112
      if (typeof window !== 'undefined') {
        const navTotal = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-total-height')) || 56
        const tabsH = 48
        offset = navTotal + tabsH + 8
      }
      const elementPosition = element.getBoundingClientRect().top + window.scrollY
      window.scrollTo({
        top: elementPosition - offset,
        behavior: 'smooth',
      })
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
          <section id="features" className="scroll-mt-[116px]">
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
              )})}            </div>
          </section>
        )}

        {/* Specifications Section */}
        {product.specifications && product.specifications.length > 0 && (
          <section id="specs" className="scroll-mt-[116px]">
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
        <section id="reviews" className="scroll-mt-[116px]">
          <h2 className="type-title mb-6 sm:mb-8">Reviews</h2>
          
          {product.reviews && product.reviews.length > 0 ? (
            <div className="flex gap-6">
              {/* Left Side - MediaBetweenText Component - Vertical */}
              <div className="flex-shrink-0 w-[80px] hidden md:flex items-start pt-4 justify-center">
                <div style={{ writingMode: 'vertical-lr' }} className="flex items-center">
                  <MediaBetweenText
                    firstText="that's a nice ("
                    secondText=") product!"
                    mediaUrl={productImage}
                    mediaType="image"
                    triggerType="hover"
                    mediaContainerClassName="w-[80px] h-[70px] overflow-hidden mx-auto"
                    className="cursor-pointer text-2xl text-[#ff5941] lowercase font-medium flex items-center"
                    leftTextClassName=""
                    rightTextClassName=""
                    animationVariants={{
                      initial: { width: 0, opacity: 0 },
                      animate: {
                        width: '60px',
                        opacity: 1,
                        transition: { duration: 0.4, type: 'spring', bounce: 0 },
                      },
                    }}
                  />
                </div>
              </div>

              {/* Right Side - Reviews Content */}
              <div className="flex-1 space-y-6 sm:space-y-8">
              {/* Rating Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 p-4 sm:p-6 bg-gray-50 rounded-[28px]">
                {/* Left: Overall Rating */}
                <div className="bg-black text-white p-6 sm:p-8 rounded-xl">
                  <p className="text-sm uppercase tracking-wider mb-3 sm:mb-4">REVIEWS</p>
                  <div className="flex items-baseline gap-2 mb-3 sm:mb-4">
                    <span className="text-5xl sm:text-6xl font-medium tabular-nums tracking-tight">
                      <TextMorph>{product.averageRating.toFixed(1)}</TextMorph>
                    </span>
                    <span className="text-2xl text-gray-300">/5</span>
                  </div>
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className={
                          i < Math.floor(product.averageRating)
                            ? 'text-white text-xl'
                            : 'text-gray-500 text-xl'
                        }
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-gray-300 tabular-nums">
                    <TextMorph>{product.totalReviews}</TextMorph> verified ratings
                  </p>
                  {(() => {
                    const hasSubmittedReview = Boolean(
                      user && product.reviews?.some((r) => r.isOwner)
                    )
                    return (
                      <button
                        onClick={handleWriteReview}
                        className={`mt-6 w-full font-medium py-3 rounded-lg transition-colors ${
                          hasSubmittedReview
                            ? 'bg-gray-300 text-gray-700 cursor-not-allowed'
                            : 'bg-white text-black hover:bg-gray-100'
                        }`}
                        disabled={hasSubmittedReview}
                      >
                        <TextMorph>
                          {hasSubmittedReview ? 'SUBMITTED THE REVIEW' : 'WRITE A REVIEW'}
                        </TextMorph>
                      </button>
                    )
                  })()}
                </div>


                {/* Right: Rating Breakdown */}
                <div className="space-y-3">
                  <p className="font-medium mb-4">Rating Snapshot</p>
                  
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = product.reviews?.filter(r => r.rating === star).length || 0
                    const percentage = product.reviews?.length 
                      ? (count / product.reviews.length) * 100 
                      : 0
                    
                    return (
                      <div key={star} className="flex items-center gap-4">
                        <span className="text-sm font-medium w-12 tabular-nums">{star} stars</span>
                        <div className="flex-1 h-2 bg-gray-200 overflow-hidden rounded-full">
                          <div
                            className="h-full bg-black rounded-full"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm text-gray-600 w-8 tabular-nums text-right">
                          <TextMorph>{count}</TextMorph>
                        </span>
                      </div>
                    )
                  })}
                  
                  <div className="pt-4 border-t mt-6">
                    <p className="font-medium mb-3">Overall Rating</p>
                    <div className="flex items-center gap-2">
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <span
                            key={i}
                            className={
                              i < Math.floor(product.averageRating)
                                ? 'text-black text-2xl'
                                : 'text-gray-300 text-2xl'
                            }
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <span className="text-lg font-medium tabular-nums">
                        <TextMorph>{product.averageRating.toFixed(1)}</TextMorph>
                      </span>
                      <span className="text-gray-600 tabular-nums">
                        <TextMorph>{product.totalReviews}</TextMorph> Reviews
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Individual Reviews */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-5">
                {product.reviews.map((review) => (
                  <div
                    key={review._id}
                    className="border border-gray-200 p-4 bg-white shadow-sm hover:shadow-md transition-shadow flex flex-col min-h-[120px] rounded-xl"
                  >
                    {/* Header: User Name and Date/Year */}
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <p className="font-medium text-lg">{review.userName}</p>
                        <div className="flex mt-1">
                          {[...Array(5)].map((_, i) => (
                            <span
                              key={i}
                              className={
                                i < review.rating
                                  ? 'text-black text-lg'
                                  : 'text-gray-300 text-lg'
                              }
                            >
                              ★
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="text-right ml-2">
                        <div className="text-sm font-medium text-gray-700">
                          {new Date(review.reviewDate).getFullYear()}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(review.reviewDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </div>
                      </div>
                    </div>
                    
                    {/* Verified Purchase Badge */}
                    {review.verifiedPurchase && (
                      <div className="mb-2">
                        <span className="text-xs bg-green-100 text-green-800 px-2.5 py-0.5 rounded-full font-medium">
                          ✓ Verified
                        </span>
                      </div>
                    )}
                    
                    {review.title && (
                      <h4 className="font-medium text-sm mb-1">{review.title}</h4>
                    )}
                    
                    <p className="text-xs text-gray-700 mb-2 line-clamp-3">{review.description}</p>
                    
                    {/* Review Images */}
                    {review.images && review.images.length > 0 && (
                      <div className="flex gap-1 flex-wrap mb-2">
                        {review.images.map((img, idx) => {
                          if (!img) return null;
                          try {
                            const imageUrl = getSanityImageUrl(img, {
                              width: 60,
                              height: 60,
                              fit: 'crop',
                              quality: 80,
                            });
                            const fullImageUrl = getSanityImageUrl(img, {
                              width: 1200,
                              height: 1200,
                              fit: 'max',
                              quality: 90,
                            });
                            return (
                              <button
                                key={idx}
                                onClick={() => setPreviewImage(fullImageUrl)}
                                className="relative w-14 h-14  overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                              >
                                <Image
                                  src={imageUrl}
                                  alt={img.alt || 'Review image'}
                                  fill
                                  className="object-cover"
                                />
                              </button>
                            );
                          } catch {
                            return null;
                          }
                        })}
                      </div>
                    )}
                    
                    {/* Delete Button - Icon Only (server-computed ownership, no email exposed) */}
                    {user && review.isOwner && (
                      <div className="mt-auto pt-2 flex justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteReviewClick(review._id)}
                          disabled={deletingReviewId === review._id}
                          className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          {deletingReviewId === review._id ? (
                            <span className="text-xs">...</span>
                          ) : (
                            <HugeiconsIcon icon={Delete02Icon} className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            </div>
          ) : (
            /* Empty State - No Reviews */
            <div className="border border-gray-200 overflow-hidden rounded-2xl">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-0">
                {/* Left Side - Black Background */}
                <div className="md:col-span-2 bg-black text-white p-8 sm:p-12 flex flex-col justify-center">
                  <p className="text-sm uppercase tracking-wider mb-4">REVIEWS</p>
                  <div className="flex items-baseline gap-2 mb-4">
                    <span className="text-5xl sm:text-6xl font-medium">0.0</span>
                    <span className="text-xl sm:text-2xl text-gray-400">/5</span>
                  </div>
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <span key={i} className="text-gray-600 text-2xl">
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="text-sm text-gray-400">0 verified ratings</p>
                  <button 
                    onClick={handleWriteReview}
                    className="mt-8 w-full bg-white text-black font-medium py-3 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    WRITE A REVIEW
                  </button>
                </div>

                {/* Right Side - Your Opinion Matters */}
                <div className="md:col-span-3 bg-white p-8 sm:p-12 flex flex-col items-center justify-center text-center">
                  <p className="text-4xl text-gray-300 italic mb-4">
                    &ldquo;Your opinion matters.&rdquo;
                  </p>
                  <p className="text-xl text-gray-400 uppercase tracking-wide">
                    BE THE FIRST TO REVIEW
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* FAQs Section */}
        {hasFaqs && (
          <section id="faqs" className="scroll-mt-[116px]">
            <h2 className="mb-6 sm:mb-8 text-2xl sm:text-3xl font-medium">FAQs</h2>
            <Accordion type="single" collapsible className="w-full space-y-4">
              {product.faqs?.filter(faq => faq && faq.question && faq.answer).map((faq, index) => (
                <AccordionItem
                  key={index}
                  value={`item-${index}`}
                  className="border border-gray-200 rounded-xl px-6 bg-white overflow-hidden shadow-2xs hover:border-gray-300 transition-colors"
                >
                  <AccordionTrigger className="text-left font-medium hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-700 pt-2">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )}

        {/* Support Section */}
        <section id="support" className="scroll-mt-[116px]">
          <h2 className="mb-6 sm:mb-8 text-2xl sm:text-3xl font-medium">Support</h2>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Side - Worldwide Assistance & Dither Map */}
            <div className="lg:col-span-7 xl:col-span-8 w-full">
              <Connect />
            </div>

            {/* Right Side - Book Component */}
            <div className="lg:col-span-5 xl:col-span-4 flex items-center justify-center lg:justify-end lg:pt-14 xl:pt-16">
              <Book 
                title="Product Manual & Documentation" 
                variant="simple"
                width={250}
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
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your review.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteReview}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh] p-0 overflow-hidden bg-black border-none" showCloseButton={false}>
          <DialogTitle className="sr-only">Review Image Preview</DialogTitle>
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            aria-label="Close image preview"
            className="absolute top-2 right-2 z-50 bg-white/90 p-2 text-black hover:bg-white transition-colors shadow-lg cursor-pointer rounded-md"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="h-5 w-5" />
          </button>
          {previewImage && (
            <div className="relative w-full h-[85vh] flex items-center justify-center">
              <Image
                src={previewImage}
                alt="Review image preview"
                fill
                className="object-contain p-4"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

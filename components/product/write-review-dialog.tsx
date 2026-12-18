'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon, StarIcon } from '@hugeicons/core-free-icons'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'
import { Dropzone, DropzoneContent, DropzoneEmptyState } from '@/components/kibo-ui/dropzone'
import { toast } from 'sonner'
import { AppTooltip } from '@/components/ui/tooltip'
import { TextMorph } from '@/components/ui/text-morph'
import { cn } from '@/lib/utils'
import { sound } from '@/lib/sound'

interface WriteReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productId: string
  productTitle: string
  userName: string
}

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'] as const
const DRAWER_SNAPS = [0.84, 0.96]
const REVIEW_FORM_ID = 'write-review-form'

export function WriteReviewDialog({
  open,
  onOpenChange,
  productId,
  productTitle,
  userName,
}: WriteReviewDialogProps) {
  const router = useRouter()
  const [snap, setSnap] = useState<number | string | null>(DRAWER_SNAPS[0])
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<File[] | undefined>()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSnap(DRAWER_SNAPS[0])
    }
    onOpenChange(nextOpen)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (rating === 0) {
      toast.error('Please select a rating')
      return
    }

    if (!title.trim()) {
      toast.error('Please enter a review title')
      return
    }

    if (comment.length < 10) {
      toast.error('Review must be at least 10 characters')
      return
    }

    if (comment.length > 1000) {
      toast.error('Review must be 1000 characters or fewer')
      return
    }

    setIsSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('productId', productId)
      formData.append('userName', userName)
      formData.append('rating', rating.toString())
      formData.append('title', title)
      formData.append('comment', comment)

      if (images && images.length > 0) {
        images.forEach((image) => {
          formData.append('images', image)
        })
      }

      const response = await fetch('/api/reviews/create', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit review')
      }

      toast.success('Review submitted successfully!', {
        description: 'Thank you for your feedback.',
      })

      setRating(0)
      setTitle('')
      setComment('')
      setImages(undefined)
      handleOpenChange(false)
      router.refresh()
    } catch (error) {
      console.error('Error submitting review:', error)
      toast.error('Failed to submit review', {
        description: error instanceof Error ? error.message : 'Please try again later.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const displayRating = hoveredRating || rating
  const isExpanded = snap === DRAWER_SNAPS[1]

  return (
    <Drawer
      open={open}
      onOpenChange={handleOpenChange}
      snapPoints={DRAWER_SNAPS}
      fadeFromIndex={0}
      activeSnapPoint={snap}
      setActiveSnapPoint={setSnap}
    >
      <DrawerContent className="data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:h-[96dvh] data-[vaul-drawer-direction=bottom]:max-h-[96dvh] rounded-t-3xl border-t border-black/[0.08] bg-background shadow-2xl">
        <DrawerClose asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Close review drawer"
            className="hidden sm:inline-flex absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-10 rounded-full bg-[#f5f3f0] text-muted-foreground hover:bg-[#ebe7e2] hover:text-foreground cursor-pointer"
          >
            <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
          </Button>
        </DrawerClose>

        <div
          className={cn(
            'flex w-full flex-col transition-[max-height] duration-200',
            isExpanded ? 'max-h-[calc(96dvh-28px)]' : 'max-h-[calc(84dvh-28px)]'
          )}
        >
          <DrawerHeader className="mx-auto flex w-full max-w-6xl flex-row items-center justify-between gap-4 border-b border-black/[0.06] px-5 pt-3 pb-3.5 sm:pl-8 sm:pr-16 xl:pr-8 text-left shrink-0">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
              <DrawerTitle className="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
                Write a Review
              </DrawerTitle>
              <DrawerDescription className="text-sm text-muted-foreground truncate">
                {productTitle}
              </DrawerDescription>
            </div>

            <Button
              type="submit"
              form={REVIEW_FORM_ID}
              disabled={isSubmitting}
              className="rounded-xl h-10 px-5 sm:px-6 bg-[#27272a] hover:bg-[#3f3f46] text-white shrink-0 cursor-pointer active:scale-[0.97] transition-[transform,background-color] duration-150"
            >
              <TextMorph>{isSubmitting ? 'Posting...' : 'Post Review'}</TextMorph>
            </Button>
          </DrawerHeader>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
            <form
              id={REVIEW_FORM_ID}
              onSubmit={handleSubmit}
              noValidate
              className="mx-auto grid w-full max-w-6xl grid-cols-1 md:grid-cols-[1.15fr_0.85fr] gap-5 md:gap-8 px-5 pt-4 pb-3 sm:px-8 sm:pt-5 sm:pb-4"
            >
              {/* Left Column: Rating, Title, Comment */}
              <div className="flex flex-col gap-4 min-w-0">
                {/* Rating Stars */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <Label className="text-sm font-medium text-foreground">
                      Rating <span className="text-[#ff5941]">*</span>
                    </Label>

                  </div>

                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isFilled = star <= displayRating
                      return (
                        <AppTooltip key={star} content={RATING_LABELS[star]} side="bottom">
                          <motion.button
                            type="button"
                            onClick={() => {
                              sound.star(star)
                              setRating(star)
                            }}
                            onMouseEnter={() => setHoveredRating(star)}
                            onMouseLeave={() => setHoveredRating(0)}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.92 }}
                            className="p-0.5 bg-transparent border-0 focus:outline-none cursor-pointer"
                            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          >
                            <HugeiconsIcon
                              icon={StarIcon}
                              className={cn(
                                'size-8 transition-colors duration-150',
                                isFilled
                                  ? 'fill-[#f5b400] text-[#f5b400]'
                                  : 'fill-transparent text-muted-foreground/35 hover:text-muted-foreground/55'
                              )}
                            />
                          </motion.button>
                        </AppTooltip>
                      )
                    })}
                  </div>
                </div>

                {/* Review Title */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="review-title" className="text-sm font-medium text-foreground">
                    Review Title <span className="text-[#ff5941]">*</span>
                  </Label>
                  <SmoothInput
                    id="review-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    maxLength={100}
                    required
                    fontSize={14}
                    caretClassName="bg-foreground"
                    wrapperClassName="w-full h-10 border border-black/[0.1] rounded-xl px-3.5 flex items-center transition-colors focus-within:border-foreground bg-[#f5f3f0]/40 focus-within:bg-background"
                    className="w-full bg-transparent text-sm font-normal text-foreground placeholder:text-muted-foreground outline-none"
                  />
                  <span className="text-xs text-muted-foreground tabular-nums">
                    <TextMorph>{title.length}</TextMorph>/100 characters
                  </span>
                </div>

                {/* Review Comment */}
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="review-comment" className="text-sm font-medium text-foreground">
                    Your Review <span className="text-[#ff5941]">*</span>
                  </Label>
                  <textarea
                    id="review-comment"
                    value={comment}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value)}
                    placeholder="Share your experience with this product..."
                    rows={3}
                    maxLength={1000}
                    required
                    className="flex min-h-[88px] w-full rounded-xl border border-black/[0.1] bg-[#f5f3f0]/40 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-none focus-visible:border-foreground focus-visible:bg-background disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                  />
                  <span className="text-xs text-muted-foreground tabular-nums">
                    <TextMorph>{comment.length}</TextMorph>/1000 characters (minimum 10)
                  </span>
                </div>
              </div>

              {/* Right Column: Image Upload */}
              <div className="flex flex-col gap-2 min-w-0">
                <Label className="text-sm font-medium text-foreground">
                  Upload Images (Optional)
                </Label>
                <Dropzone
                  accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
                  maxFiles={5}
                  maxSize={1024 * 1024 * 5}
                  onDrop={setImages}
                  onError={(error) => toast.error(error.message)}
                  src={images}
                  className="flex-1 min-h-[150px] md:min-h-[216px] py-6 rounded-xl border-dashed border-black/[0.12] bg-[#f5f3f0]/40 hover:bg-[#f5f3f0]/75 transition-colors"
                >
                  <DropzoneEmptyState />
                  <DropzoneContent />
                </Dropzone>
                <span className="text-xs text-muted-foreground">
                  Upload up to 5 images (PNG, JPG, JPEG, WEBP). Max 5MB per image.
                </span>
              </div>
            </form>

            {/* Full-Width Rectangular Banner (1400:120 aspect ratio) */}
            <div className="mx-auto w-full max-w-[1400px] px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:pb-6">
              <div className="relative w-full aspect-[16/5] sm:aspect-[1400/120] overflow-hidden rounded-xl border border-black/[0.06] bg-[#e6d5be]">
                <Image
                  src="https://res.cloudinary.com/awi6am1f/image/upload/f_auto,q_auto/v1797006614/review-drawer-banner.jpg"
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 1400px"
                  className="object-cover object-right pointer-events-none select-none"
                />
              </div>
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

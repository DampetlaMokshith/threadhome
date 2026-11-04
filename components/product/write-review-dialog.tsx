'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import { StarIcon } from '@hugeicons/core-free-icons'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'
import { Dropzone, DropzoneContent, DropzoneEmptyState } from '@/components/kibo-ui/dropzone'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast } from 'sonner'

interface WriteReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productId: string
  productTitle: string
  userEmail: string
  userName: string
}

export function WriteReviewDialog({
  open,
  onOpenChange,
  productId,
  productTitle,
  userEmail: _userEmail,
  userName,
}: WriteReviewDialogProps) {
  const [rating, setRating] = useState(0)
  const [hoveredRating, setHoveredRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')
  const [images, setImages] = useState<File[] | undefined>()
  const [isVerifiedPurchase, setIsVerifiedPurchase] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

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

    if (comment.length > 200) {
      toast.error('Review must be less than 200 characters')
      return
    }

    setIsSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('productId', productId)
      formData.append('userName', userName)
      // userEmail is intentionally omitted — the API reads it from
      // the verified Supabase session server-side (cannot be spoofed)
      formData.append('rating', rating.toString())
      formData.append('title', title)
      formData.append('comment', comment)
      formData.append('isVerifiedPurchase', isVerifiedPurchase.toString())

      // Add images if any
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

      // Reset form
      setRating(0)
      setTitle('')
      setComment('')
      setImages(undefined)
      setIsVerifiedPurchase(false)
      onOpenChange(false)

      // Reload page to show new review
      setTimeout(() => {
        window.location.reload()
      }, 1000)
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl font-medium">Write a Review</DialogTitle>
          <p className="text-sm text-gray-600">{productTitle}</p>
        </DialogHeader>

        <ScrollArea className="h-[calc(90vh-120px)] pr-4">
          <form onSubmit={handleSubmit} className="space-y-6 mt-4">
            {/* Rating Stars */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Rating *</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <motion.button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="focus:outline-none"
                  >
                    <HugeiconsIcon icon={StarIcon}
                      size={32}
                      className={`transition-colors ${star <= displayRating
                          ? 'fill-black text-black'
                          : 'text-gray-300'
                        }`}
                    />
                  </motion.button>
                ))}
              </div>
              {rating > 0 && (
                <p className="text-sm text-gray-600">
                  {rating === 1 && 'Poor'}
                  {rating === 2 && 'Fair'}
                  {rating === 3 && 'Good'}
                  {rating === 4 && 'Very Good'}
                  {rating === 5 && 'Excellent'}
                </p>
              )}
            </div>

            {/* Review Title */}
            <div className="space-y-2">
              <label htmlFor="title" className="text-sm font-medium">
                Review Title *
              </label>
              <SmoothInput
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your experience"
                maxLength={100}
                required
                fontSize={14}
                caretClassName="bg-black"
                wrapperClassName="w-full h-10 border border-input rounded-md px-3 flex items-center transition-colors focus-within:border-black bg-background shadow-2xs"
                className="w-full bg-transparent text-sm font-normal text-foreground placeholder:text-muted-foreground outline-none"
              />
              <p className="text-xs text-gray-500">{title.length}/100 characters</p>
            </div>

            {/* Review Comment */}
            <div className="space-y-2">
              <label htmlFor="comment" className="text-sm font-medium">
                Your Review *
              </label>
              <textarea
                id="comment"
                value={comment}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value)}
                placeholder="Share your experience with this product..."
                rows={5}
                maxLength={200}
                required
                className="flex min-h-[80px] w-full border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
              <p className="text-xs text-gray-500">
                {comment.length}/200 characters (minimum 10)
              </p>
            </div>

            {/* Image Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Upload Images (Optional)</label>
              <Dropzone
                accept={{ 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] }}
                maxFiles={5}
                maxSize={1024 * 1024 * 5}
                onDrop={setImages}
                onError={(error) => toast.error(error.message)}
                src={images}
                className="h-32"
              >
                <DropzoneEmptyState />
                <DropzoneContent />
              </Dropzone>
              <p className="text-xs text-gray-500">
                Upload up to 5 images (PNG, JPG, JPEG, WEBP). Max 5MB per image.
              </p>
            </div>

            {/* Verified Purchase */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="verified"
                checked={isVerifiedPurchase}
                onChange={(e) => setIsVerifiedPurchase(e.target.checked)}
                className="w-4 h-4 border-gray-300 text-black focus:ring-black"
              />
              <label htmlFor="verified" className="text-sm">
                I purchased this product
              </label>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-black hover:bg-gray-800"
              >
                {isSubmitting ? 'Posting...' : 'Post Review'}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

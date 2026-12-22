'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { HugeiconsIcon } from '@hugeicons/react'
import { Copy01Icon, SentIcon, Tick01Icon } from '@hugeicons/core-free-icons'
import { Copy01DuotoneIcon } from '@/components/icons/copy-01-icon'
import { InteractiveHoverButton } from '@/components/shadcn-space/button/button-19'

interface ShareProductDialogProps {
  productTitle: string
  productImage: string
  productUrl: string
  iconOnly?: boolean
}

const SOCIAL_PLATFORMS = [
  {
    name: 'WhatsApp',
    platform: 'whatsapp',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/v1797006614/idCBBZAMfN_logos.svg',
    iconClass: 'size-6',
  },
  {
    name: 'Facebook',
    platform: 'facebook',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/v1797007176/Symbol.svg',
    iconClass: 'size-6',
  },
  {
    name: 'X (Twitter)',
    platform: 'twitter',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/v1797006612/idJxGuURW1_logos.svg',
    iconClass: 'size-4.5',
  },
  {
    name: 'Telegram',
    platform: 'telegram',
    src: 'https://res.cloudinary.com/awi6am1f/image/upload/v1797007176/Symbol_1.svg',
    iconClass: 'size-6',
  },
]

export function ShareProductDialog({ productTitle, productImage, productUrl, iconOnly = false }: ShareProductDialogProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(productUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const shareOnSocial = (platform: string) => {
    const encodedUrl = encodeURIComponent(productUrl)
    const encodedTitle = encodeURIComponent(productTitle)
    
    const urls: Record<string, string> = {
      whatsapp: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
    }

    if (urls[platform]) {
      window.open(urls[platform], '_blank', 'width=600,height=400')
    }
  }

  return (
    <>
      {iconOnly ? (
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setOpen(true)}
          aria-label="Share product"
          className="size-11 shrink-0 rounded-[10px] border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700"
        >
          <HugeiconsIcon icon={SentIcon} className="size-5" />
        </Button>
      ) : (
        <InteractiveHoverButton
          onClick={() => setOpen(true)}
          aria-label="Share product"
          className="shrink-0"
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="sm:max-w-2xl md:max-w-[720px]"
        >
          <DialogHeader>
            <DialogTitle>Share Product</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Side - Product Image */}
            <div className="aspect-square relative bg-white overflow-hidden rounded-lg">
              <Image
                src={productImage}
                alt={productTitle}
                fill
                sizes="(max-width: 768px) 100vw, 320px"
                className="object-cover"
              />
            </div>

            {/* Right Side - Share Options */}
            <div className="space-y-6">
              <div>
                <h2 className="text-lg text-black font-medium">{productTitle}</h2>
              </div>

              {/* Product Link */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-2 block">
                  PRODUCT LINK
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={productUrl}
                    readOnly
                    className="flex-1 px-3.5 py-2 text-sm border rounded-[10px] border-neutral-200 bg-neutral-50 text-neutral-900 focus:outline-none"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopy}
                    className="group size-10 shrink-0 rounded-[10px] border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-95 transition-all cursor-pointer"
                    aria-label={copied ? 'Link copied' : 'Copy product link'}
                  >
                    {copied ? (
                      <HugeiconsIcon icon={Tick01Icon} className="size-4 text-black" strokeWidth={2.5} />
                    ) : (
                      <span className="relative size-4 flex items-center justify-center">
                        <HugeiconsIcon
                          icon={Copy01Icon}
                          className="size-4 text-black transition-opacity duration-150 group-hover:opacity-0"
                          strokeWidth={1.8}
                        />
                        <Copy01DuotoneIcon
                          size={16}
                          className="absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                        />
                      </span>
                    )}
                  </Button>
                </div>
              </div>

              {/* Social Media Share */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-3 block">
                  SHARE ON SOCIAL MEDIA
                </label>
                <div className="flex items-center gap-3">
                  {SOCIAL_PLATFORMS.map((platform) => (
                    <button
                      key={platform.platform}
                      type="button"
                      onClick={() => shareOnSocial(platform.platform)}
                      className="size-11 rounded-full border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-xs group"
                      aria-label={`Share on ${platform.name}`}
                      title={platform.name}
                    >
                      <Image
                        src={platform.src}
                        alt={platform.name}
                        width={24}
                        height={24}
                        unoptimized
                        className={`${platform.iconClass} object-contain transition-transform duration-200 group-hover:scale-110`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

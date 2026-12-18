'use client'

import React, { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { VibrantBrandLogo } from '@/components/layout/vibrant-brand-logo'
import { sound } from '@/lib/sound'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface AuthSplitShellProps {
  topLinkLabel: string
  topLinkHref: string
  children: React.ReactNode
}

export function GoogleMarkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  )
}

export function AuthLegalNotice({ mode }: { mode: 'signin' | 'signup' }) {
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null)

  return (
    <>
      <p className="mt-5 text-center text-xs leading-relaxed text-neutral-500">
        {mode === 'signin' ? 'By signing in, you agree to our ' : 'By signing up, you agree to our '}
        <button
          type="button"
          onClick={() => setLegalDoc('terms')}
          className="underline underline-offset-2 text-neutral-700 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          Terms of Service
        </button>
        {' and '}
        <button
          type="button"
          onClick={() => setLegalDoc('privacy')}
          className="underline underline-offset-2 text-neutral-700 hover:text-neutral-950 transition-colors cursor-pointer"
        >
          Privacy Policy
        </button>
        .
      </p>

      <Dialog open={legalDoc !== null} onOpenChange={(open) => !open && setLegalDoc(null)}>
        <DialogContent className="sm:max-w-md font-switzer">
          <DialogHeader>
            <DialogTitle>
              {legalDoc === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
            </DialogTitle>
            <DialogDescription>
              {legalDoc === 'terms'
                ? 'Orders placed on ThreadHome include complimentary 2-year appliance warranty coverage and 7-day easy returns on unused items across India.'
                : 'ThreadHome uses your email and profile only for authentication, order tracking via Shopify, wishlist sync, and support inquiries.'}
            </DialogDescription>
          </DialogHeader>
          <div className="text-sm text-neutral-600 space-y-2">
            <p>
              Questions? Reach our Bengaluru team at{' '}
              <a href="mailto:support@threadhome.in" className="text-neutral-950 font-medium underline">
                support@threadhome.in
              </a>{' '}
              or visit our{' '}
              <Link href="/about#contact" className="text-neutral-950 font-medium underline">
                About &amp; Support
              </Link>{' '}
              page.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function AuthSplitShell({
  topLinkLabel,
  topLinkHref,
  children,
}: AuthSplitShellProps) {
  const router = useRouter()

  const handleBack = () => {
    sound.back()
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back()
    } else {
      router.push('/')
    }
  }

  return (
    <div className="min-h-dvh w-full grid grid-cols-1 lg:grid-cols-[2fr_3fr] lg:h-dvh lg:overflow-hidden bg-white font-switzer">
      {/* Left Visual Column (~40% width, matching Tailark Quartz split layout) */}
      <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-b from-[#e6eaee] via-[#f4f2ec] to-[#d6dde4]">
        <Image
          src="/footerhome.webp"
          alt="ThreadHome coastal home illustration"
          fill
          priority
          sizes="40vw"
          className="object-cover object-[24%_bottom] select-none pointer-events-none"
          unoptimized
        />

        {/* Subtle bottom dark gradient overlay so editorial quote stays legible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/85 via-black/45 to-transparent"
        />

        <div className="relative z-10 mt-auto p-10 xl:p-12">
          <blockquote className="max-w-md space-y-2.5 text-white">
            <p className="text-lg xl:text-[19px] font-medium leading-snug tracking-tight">
              &ldquo;The best way to predict the future is to create it.&rdquo;
            </p>
            <footer className="text-sm font-normal text-white/75">
              — Peter Drucker
            </footer>
          </blockquote>
        </div>
      </div>

      {/* Right Auth Column (~60% width on desktop, full width on mobile) */}
      <div className="flex flex-col justify-between min-h-dvh lg:h-dvh lg:overflow-y-auto bg-white px-6 py-5 sm:px-10 sm:py-6">
        {/* Top Navigation Header Row inside Right Column */}
        <header className="flex items-center justify-between w-full shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="size-8  hover:bg-neutral-20 text-neutral-700 hover:text-neutral-950 flex items-center justify-center transition-colors cursor-pointer active:scale-95 shrink-0"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
            </button>
            <VibrantBrandLogo
              variant="standalone"
              showLabel={true}
              iconSize={26}
              label="ThreadHome"
              labelClassName="text-[15px] leading-[26px]"
              className="text-neutral-950"
            />
          </div>

          <Link
            href={topLinkHref}
            className="text-sm font-medium text-neutral-600 hover:text-neutral-950 transition-colors"
          >
            {topLinkLabel}
          </Link>
        </header>

        {/* Centered Form Card Slot */}
        <main className="mx-auto my-auto w-full max-w-[360px] py-4">
          {children}
        </main>

        {/* Spacer preserving optical centering vs top header bar */}
        <div className="h-2 shrink-0" aria-hidden="true" />
      </div>
    </div>
  )
}

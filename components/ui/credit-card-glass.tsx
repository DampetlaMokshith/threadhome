import { forwardRef, type ComponentPropsWithoutRef } from 'react'

import { cn } from '@/lib/utils'

export type CreditCardGlassProps = Readonly<
  {
    holderName?: string
    cardNumber?: string
    expiryDate?: string
    tier?: string
  } & ComponentPropsWithoutRef<'div'>
>

/**
 * Glassmorphism credit card display adapted from Opensource UI (`credit-card-glass`)
 * and tuned with ThreadHome Switzer typography and responsive proportions.
 */
export const CreditCardGlass = forwardRef<HTMLDivElement, CreditCardGlassProps>(
  (
    {
      className,
      holderName = 'ThreadHome Member',
      cardNumber = '4532 •••• •••• 7891',
      expiryDate = '09/28',
      tier = 'Platinum',
      ...props
    },
    ref,
  ) => (
    <div
      ref={ref}
      data-slot="credit-card-glass"
      className={cn(
        'group relative w-full max-w-[360px] aspect-[1.586/1] min-h-[184px] overflow-hidden rounded-2xl font-switzer select-none shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)] ring-1 ring-inset ring-white/12',
        className,
      )}
      {...props}
    >
      {/* Background */}
      <div
        data-slot="credit-card-glass-background"
        className="absolute inset-0 bg-linear-to-br from-neutral-800 via-neutral-900 to-black"
      />

      {/* Specular Glass Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-linear-to-tr from-white/[0.02] via-transparent to-white/[0.11]"
      />

      {/* Glow Effects */}
      <div
        data-slot="credit-card-glass-glow-top"
        className="pointer-events-none absolute top-[-20%] right-[-10%] h-40 w-40 rounded-full bg-teal-500/30 blur-[50px] transition-colors duration-700 group-hover:bg-teal-500/40"
      />

      <div
        data-slot="credit-card-glass-glow-bottom"
        className="pointer-events-none absolute bottom-[-30%] left-[-10%] h-48 w-48 rounded-full bg-cyan-500/20 blur-[60px]"
      />

      {/* Card Content */}
      <div
        data-slot="credit-card-glass-content"
        className="relative z-10 flex h-full flex-col justify-between p-5"
      >
        {/* Top Section */}
        <div
          data-slot="credit-card-glass-header"
          className="flex items-start justify-between gap-2"
        >
          <div
            data-slot="credit-card-glass-chip"
            className="h-7 w-10 rounded-md bg-linear-to-br from-amber-300 to-amber-500 opacity-90 ring-1 ring-inset ring-amber-100/40"
          />

          <span className="font-mono text-[10px] tracking-[0.2em] text-white/45 uppercase">
            {tier}
          </span>
        </div>

        {/* Bottom Section */}
        <div data-slot="credit-card-glass-details">
          <p className="mb-3 font-mono text-[15px] sm:text-[17px] tracking-[0.14em] text-white/95 tabular-nums whitespace-nowrap">
            {cardNumber}
          </p>

          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="mb-0.5 font-mono text-[8px] tracking-widest text-white/35 uppercase">
                Card Holder
              </p>

              <p className="truncate text-xs font-medium tracking-wider text-white/85 uppercase">
                {holderName}
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="mb-0.5 font-mono text-[8px] tracking-widest text-white/35 uppercase">
                Expires
              </p>

              <p className="font-mono text-xs text-white/85 tabular-nums">{expiryDate}</p>
            </div>

            {/* Payment Network */}
            <div
              data-slot="credit-card-glass-network"
              className="flex shrink-0 -space-x-2"
            >
              <div className="h-7 w-7 rounded-full bg-red-500/80 opacity-90" />
              <div className="h-7 w-7 rounded-full bg-amber-500/80 opacity-90" />
            </div>
          </div>
        </div>
      </div>
    </div>
  ),
)

CreditCardGlass.displayName = 'CreditCardGlass'

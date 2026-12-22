'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { Card } from '@/components/ui/card'
import { HugeiconsIcon } from '@hugeicons/react'
import { ChartLineData02Icon } from '@hugeicons/core-free-icons'
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from 'motion/react'

function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  isInView = true,
}: {
  value: number
  prefix?: string
  suffix?: string
  isInView?: boolean
}) {
  const count = useMotionValue(0)
  const rounded = useTransform(count, (latest) =>
    Math.round(latest).toLocaleString('en-IN')
  )

  useEffect(() => {
    if (isInView) {
      const controls = animate(count, value, { duration: 1.5 })
      return controls.stop
    }
  }, [count, value, isInView])

  return (
    <span>
      {prefix}
      <motion.span>{rounded}</motion.span>
      {suffix}
    </span>
  )
}

export function Card04() {
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.2 })

  return (
    <div ref={ref} className="h-full w-full">
      <Card className="h-full p-5 sm:p-6 bg-[#141517] border-white/10 rounded-[24px] relative overflow-hidden flex flex-col justify-between text-white">
        <Image
          src="/grainient/red-aura.png"
          alt=""
          fill
          sizes="500px"
          className="object-cover opacity-55 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-black/55 via-black/35 to-black/75"
        />

        <div className="relative z-10 flex flex-col justify-between h-full gap-6">
          <div className="flex gap-3.5 items-center">
            <div className="h-11 w-11 rounded-[12px] bg-white flex items-center justify-center shrink-0 shadow-xs">
              <HugeiconsIcon icon={ChartLineData02Icon} className="size-5 text-neutral-900" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-medium text-white leading-snug">
                Direct Showroom Dispatch
              </h3>
              <p className="text-xs text-white/70 mt-0.5">
                Verified flagship hardware across India
              </p>
            </div>
          </div>

          <div className="flex items-stretch w-full pt-2">
            <div className="border-e border-white/20 pe-4 sm:pe-6">
              <p className="text-white/75 text-xs mb-1">Homes Equipped</p>
              <div className="text-white text-2xl sm:text-3xl font-medium tracking-tight tabular-nums">
                <AnimatedCounter value={12480} isInView={isInView} suffix="+" />
              </div>
            </div>

            <div className="ps-4 sm:ps-6">
              <p className="text-white/75 text-xs mb-1">Warranty Cover</p>
              <div className="text-white text-2xl sm:text-3xl font-medium tracking-tight tabular-nums">
                <AnimatedCounter value={24} isInView={isInView} suffix=" mo" />
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default Card04

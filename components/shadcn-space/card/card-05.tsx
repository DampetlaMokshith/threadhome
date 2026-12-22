'use client'

import Image from 'next/image'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

type DashboardMetric = {
  label: string
  value: string
  percentage: string
  isPositive?: boolean
}

type MainDashboardData = {
  title: string
  description: string
  metrics: DashboardMetric[]
}

type WidgetProps = {
  mainDashboard?: MainDashboardData
}

const mainDashboardData: MainDashboardData = {
  title: 'Efficiency & Dispatch Standards',
  description: 'Measured across insured nationwide orders',
  metrics: [
    {
      label: 'On-Time Delivery',
      value: '98.6%',
      percentage: '2–4d',
      isPositive: true,
    },
    {
      label: 'Energy Savings',
      value: '5-Star',
      percentage: '+32%',
      isPositive: true,
    },
  ],
}

export function Card05({ mainDashboard = mainDashboardData }: WidgetProps) {
  return (
    <Card className="p-0 ring-0 border border-black/[0.06] bg-white rounded-[24px] relative h-full w-full overflow-hidden shadow-xs">
      <CardContent className="p-5 sm:p-6 h-full flex flex-col justify-between gap-7 relative z-10">
        <div>
          <h3 className="text-base sm:text-lg font-medium text-foreground tracking-tight">
            {mainDashboard.title}
          </h3>
          <p className="text-xs font-normal text-muted-foreground mt-0.5">
            {mainDashboard.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {mainDashboard.metrics.map((metric, index) => (
            <div key={metric.label} className="flex items-center gap-4 sm:gap-6">
              <div>
                <p className="text-xs font-normal text-muted-foreground">
                  {metric.label}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <p className="text-2xl font-medium text-foreground tabular-nums tracking-tight">
                    {metric.value}
                  </p>
                  <Badge
                    className={cn(
                      'font-medium text-[11px] border-0 shadow-none',
                      metric.isPositive
                        ? 'bg-emerald-500/12 text-emerald-700'
                        : 'bg-red-500/10 text-red-700'
                    )}
                  >
                    {metric.percentage}
                  </Badge>
                </div>
              </div>
              {index < mainDashboard.metrics.length - 1 && (
                <Separator orientation="vertical" className="h-11 bg-black/[0.08]" />
              )}
            </div>
          ))}
        </div>
      </CardContent>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 -right-6 size-32 rounded-full overflow-hidden opacity-25 [mask-image:radial-gradient(circle,black_30%,transparent_75%)] [-webkit-mask-image:radial-gradient(circle,black_30%,transparent_75%)]"
      >
        <Image
          src="/grainient/liquid-glass.png"
          alt=""
          fill
          sizes="128px"
          className="object-cover"
        />
      </div>
    </Card>
  )
}

export default Card05

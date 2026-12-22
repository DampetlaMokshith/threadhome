'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { sound } from '@/lib/sound'
import type { Product } from '@/types/product'

export interface Card03Item {
  title: string
  price: string
  share: number
  href: string
}

const DEFAULT_ITEMS: Card03Item[] = [
  {
    title: 'Samsung 55" Neo QLED 4K',
    price: '₹91,150',
    share: 78,
    href: '/products/product3',
  },
  {
    title: 'LG 242L Door Cooling+ Fridge',
    price: '₹28,990',
    share: 64,
    href: '/products/product2',
  },
]

export function Card03({ products = [] }: { products?: Product[] }) {
  const items: Card03Item[] =
    products.length >= 2
      ? products.slice(0, 2).map((p, idx) => {
          const rawPrice =
            p.shopifyProduct?.store?.variants?.[0]?.store?.price ??
            p.shopifyProduct?.store?.priceRange?.minVariantPrice
          return {
            title: p.title.length > 26 ? `${p.title.slice(0, 26)}…` : p.title,
            price: rawPrice ? `₹${rawPrice.toLocaleString('en-IN')}` : DEFAULT_ITEMS[idx].price,
            share: idx === 0 ? 78 : 64,
            href: p.slug?.current ? `/products/${encodeURIComponent(p.slug.current)}` : '/products',
          }
        })
      : DEFAULT_ITEMS

  return (
    <Card className="relative overflow-hidden h-full bg-[#27272a] border-black/[0.08] rounded-[24px] flex flex-col justify-between p-0 w-full shadow-[0_18px_40px_-24px_rgba(20,21,23,0.3)]">
      <div className="relative overflow-hidden pt-5 px-5 pb-4">
        <Image
          src="/grainient/temporal-2.png"
          alt=""
          fill
          sizes="400px"
          className="object-cover opacity-80 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-black/35 to-[#27272a]"
        />
        <CardHeader className="relative z-10 p-0">
          <CardTitle className="text-base sm:text-lg font-medium text-white tracking-tight">
            Best Selling Appliances
          </CardTitle>
          <p className="text-xs text-white/75 mt-0.5">
            Highest verified customer demand this month
          </p>
        </CardHeader>
      </div>

      <CardContent className="relative z-10 p-3 pt-0">
        <div className="bg-white p-4 sm:p-5 flex flex-col gap-4 rounded-[18px] border border-black/[0.04]">
          {items.map((item, idx) => (
            <Link
              key={item.title}
              href={item.href}
              onClick={() => sound.tap()}
              className="group block"
            >
              <div className="flex justify-between items-baseline gap-2 mb-2.5">
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-[15px] font-medium text-foreground truncate group-hover:underline underline-offset-4">
                    {item.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-muted-foreground tabular-nums mt-0.5">
                    {item.price}
                  </p>
                </div>
                <Badge
                  className={cn(
                    'text-xs font-medium h-auto px-2 py-0.5 shrink-0 tabular-nums border-0',
                    idx === 0
                      ? 'bg-neutral-950/10 text-neutral-950'
                      : 'bg-blue-600/10 text-blue-700'
                  )}
                >
                  {item.share}%
                </Badge>
              </div>
              <Progress
                value={item.share}
                className={cn(
                  'w-full h-1.5',
                  idx === 0
                    ? '**:data-[slot=progress-indicator]:bg-neutral-950 **:data-[slot=progress-track]:bg-neutral-200'
                    : '**:data-[slot=progress-indicator]:bg-blue-600 **:data-[slot=progress-track]:bg-blue-600/15'
                )}
              />
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default Card03

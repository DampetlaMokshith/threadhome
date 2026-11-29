'use client'

import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { PackageIcon } from '@hugeicons/core-free-icons'
import { cn } from '@/lib/utils'
import type { OrderItem } from '@/lib/supabase/orders'

interface OrderItemsThumbnailsProps {
  items?: OrderItem[]
  size?: 'md' | 'lg'
  className?: string
}

function ProductTile({
  item,
  iconClassName = 'h-3 w-3',
  className,
}: {
  item?: OrderItem
  iconClassName?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative aspect-square w-full overflow-hidden rounded-[6px] border border-neutral-200/70 bg-white',
        className
      )}
    >
      {item?.image_url ? (
        <Image
          src={item.image_url}
          alt={item.product_title}
          fill
          sizes="56px"
          className="object-cover scale-100"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-neutral-50">
          <HugeiconsIcon icon={PackageIcon} className={cn('text-neutral-300', iconClassName)} />
        </div>
      )}
    </div>
  )
}

/**
 * Renders a square-aspect product thumbnail or multi-product collage
 * for 1, 2, 3, 4, or 5+ items without cropping or stretching any image.
 */
export function OrderItemsThumbnails({
  items = [],
  size = 'md',
  className,
}: OrderItemsThumbnailsProps) {
  const count = items.length
  const boxSizeClass = size === 'lg' ? 'w-16 h-16' : 'w-14 h-14'

  if (count === 0) {
    return (
      <div
        className={cn(
          boxSizeClass,
          'flex flex-shrink-0 items-center justify-center rounded-md border border-neutral-200/80 bg-neutral-50',
          className
        )}
      >
        <HugeiconsIcon icon={PackageIcon} className="h-5 w-5 text-neutral-300" />
      </div>
    )
  }

  if (count === 1) {
    const item = items[0]
    return (
      <div
        className={cn(
          boxSizeClass,
          'relative flex-shrink-0 overflow-hidden rounded-md border border-neutral-200/80 bg-white',
          className
        )}
      >
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.product_title}
            fill
            sizes="64px"
            className="object-cover scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-neutral-50">
            <HugeiconsIcon icon={PackageIcon} className="h-5 w-5 text-neutral-300" />
          </div>
        )}
      </div>
    )
  }

  if (count === 2) {
    return (
      <div
        className={cn(
          boxSizeClass,
          'flex flex-shrink-0 items-center justify-center gap-0.5 rounded-md border border-neutral-200/80 bg-neutral-100/70 p-0.5',
          className
        )}
      >
        {items.slice(0, 2).map((item, idx) => (
          <ProductTile
            key={item.id || idx}
            item={item}
            iconClassName="h-2.5 w-2.5"
            className="w-1/2"
          />
        ))}
      </div>
    )
  }

  if (count === 3) {
    return (
      <div
        className={cn(
          boxSizeClass,
          'flex flex-shrink-0 flex-col justify-center gap-0.5 rounded-xl border border-neutral-200/80 bg-neutral-100/70 p-0.5',
          className
        )}
      >
        <div className="grid grid-cols-2 gap-0.5">
          {items.slice(0, 2).map((item, idx) => (
            <ProductTile
              key={item.id || idx}
              item={item}
              iconClassName="h-2 w-2"
            />
          ))}
        </div>
        <div className="flex justify-center">
          <ProductTile
            item={items[2]}
            iconClassName="h-2 w-2"
            className="w-[calc(50%-1px)]"
          />
        </div>
      </div>
    )
  }

  // 4 or more items: crisp 2x2 square grid, with "+N" overlay on the 4th tile when > 4
  const overflowCount = count > 4 ? count - 3 : 0

  return (
    <div
      className={cn(
        boxSizeClass,
        'grid flex-shrink-0 grid-cols-2 grid-rows-2 gap-0.5 rounded-xl border border-neutral-200/80 bg-neutral-100/70 p-0.5',
        className
      )}
    >
      {items.slice(0, overflowCount > 0 ? 3 : 4).map((item, idx) => (
        <ProductTile
          key={item.id || idx}
          item={item}
          iconClassName="h-2 w-2"
        />
      ))}
      {overflowCount > 0 && (
        <div className="relative aspect-square w-full overflow-hidden rounded-[6px] border border-neutral-200/70 bg-white">
          {items[3]?.image_url && (
            <Image
              src={items[3].image_url}
              alt={items[3].product_title}
              fill
              sizes="32px"
              className="object-cover scale-105"
            />
          )}
          <div className="absolute inset-0 flex items-center justify-center bg-neutral-950/65 text-[10px] font-semibold tracking-tight text-white">
            +{overflowCount}
          </div>
        </div>
      )}
    </div>
  )
}

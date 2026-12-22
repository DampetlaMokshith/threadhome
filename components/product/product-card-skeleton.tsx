export default function ProductCardSkeleton() {
  return (
    <div className="h-full bg-white rounded-[20px] border border-black/[0.07] flex flex-col justify-between overflow-hidden">
      {/* Image Pedestal Skeleton */}
      <div className="p-2.5 pb-0">
        <div className="relative aspect-[4/3] w-full rounded-[14px] bg-[#f5f3f0] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-[#f5f3f0] via-white/70 to-[#f5f3f0] bg-[length:200%_100%] animate-shimmer" />

          {/* Status Pill Skeleton */}
          <div className="absolute top-2.5 left-2.5 z-10">
            <div className="h-5 w-11 bg-white/90 rounded-full animate-pulse" />
          </div>

          {/* Wishlist Heart Skeleton */}
          <div className="absolute top-2.5 right-2.5 z-10">
            <div className="size-9 bg-white/90 rounded-full animate-pulse" />
          </div>
        </div>
      </div>

      {/* Content & Footer Skeleton */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
        <div className="space-y-1.5">
          {/* Brand · Category & Rating */}
          <div className="flex items-center justify-between gap-2 min-h-[18px]">
            <div className="h-3 w-28 bg-[#f5f3f0] rounded-[4px] animate-pulse" />
            <div className="h-3 w-9 bg-[#f5f3f0] rounded-[4px] animate-pulse" />
          </div>

          {/* 2-line Title Skeleton matching min-h-[2.7rem] */}
          <div className="space-y-2 pt-0.5 min-h-[2.7rem]">
            <div className="h-4 w-full bg-[#f5f3f0] rounded-[6px] animate-pulse" />
            <div className="h-4 w-3/4 bg-[#f5f3f0] rounded-[6px] animate-pulse" />
          </div>
        </div>

        {/* Price & Icon-Only Trolley Button Skeleton */}
        <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2.5">
          <div className="space-y-1.5">
            <div className="h-5 w-20 bg-[#f5f3f0] rounded-[6px] animate-pulse" />
            <div className="h-3 w-28 bg-[#f5f3f0]/80 rounded-[4px] animate-pulse" />
          </div>

          <div className="size-10 rounded-[12px] bg-[#f5f3f0] animate-pulse shrink-0" />
        </div>
      </div>
    </div>
  )
}

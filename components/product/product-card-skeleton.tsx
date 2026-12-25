export default function ProductCardSkeleton() {
  return (
    <div className="flex flex-col h-full">
      <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full rounded-[16px] sm:rounded-[22px] bg-[#fafaf9] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#f5f3f0]/70 via-white/80 to-[#f5f3f0]/70 bg-[length:200%_100%] animate-shimmer" />
      </div>
      <div className="pt-2.5 sm:pt-3.5 px-0.5 sm:px-1.5 flex-1 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 min-h-[16px]">
          <div className="h-3 w-20 sm:w-24 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
          <div className="h-3 w-7 sm:w-8 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
        </div>
        <div className="space-y-1.5 pt-0.5">
          <div className="h-4 w-full bg-[#e7e5e0] rounded-[6px] animate-pulse" />
          <div className="h-4 w-3/4 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
        </div>
        <div className="mt-auto pt-2 flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2.5">
          <div className="h-5 w-20 sm:w-24 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
          <div className="h-8 sm:h-9 w-full sm:w-28 bg-[#e7e5e0] rounded-[9px] sm:rounded-[10px] animate-pulse shrink-0" />
        </div>
      </div>
    </div>
  )
}

export default function ProductCardSkeleton() {
  return (
    <div className="flex flex-col h-full">
      <div className="relative aspect-[16/10] sm:aspect-[5/4] w-full rounded-[22px] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-[#f5f3f0]/70 via-white to-[#f5f3f0]/70 bg-[length:200%_100%] animate-shimmer" />
      </div>
      <div className="pt-3.5 px-1 flex-1 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 min-h-[16px]">
          <div className="h-3 w-24 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
          <div className="h-3 w-8 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
        </div>
        <div className="space-y-1.5 pt-0.5">
          <div className="h-4 w-full bg-[#e7e5e0] rounded-[6px] animate-pulse" />
          <div className="h-4 w-3/4 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
        </div>
        <div className="mt-auto pt-2 flex items-center justify-between gap-2.5">
          <div className="h-5 w-24 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
          <div className="h-9 w-28 bg-[#e7e5e0] rounded-[10px] animate-pulse shrink-0" />
        </div>
      </div>
    </div>
  )
}

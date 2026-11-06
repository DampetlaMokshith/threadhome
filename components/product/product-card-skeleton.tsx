export default function ProductCardSkeleton() {
  return (
    <div className="group relative">
      <div className="relative bg-white rounded-[18px] overflow-hidden shadow-[0_10px_50px_0_rgba(0,0,0,0.1)]">
        {/* Image Skeleton */}
        <div className="relative aspect-square bg-gray-200 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 bg-[length:200%_100%] animate-shimmer" />
          
          {/* Badge Skeleton */}
          <div className="absolute top-3 left-3 z-10">
            <div className="h-6 w-12 bg-gray-300 rounded-[6px] animate-pulse" />
          </div>
          
          {/* Heart Icon Skeleton */}
          <div className="absolute top-3 right-3 z-10">
            <div className="h-9 w-9 bg-gray-300 rounded-[6px] animate-pulse" />
          </div>
        </div>

        {/* Content Skeleton */}
        <div className="p-4 space-y-3">
          {/* Brand */}
          <div className="h-3 w-20 bg-gray-200 rounded-[4px] animate-pulse" />
          
          {/* Title */}
          <div className="space-y-2">
            <div className="h-4 w-full bg-gray-200 rounded-[6px] animate-pulse" />
            <div className="h-4 w-3/4 bg-gray-200 rounded-[6px] animate-pulse" />
          </div>
          
          {/* Ratings */}
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-3 w-3 bg-gray-200 rounded-full animate-pulse" />
              ))}
            </div>
            <div className="h-3 w-8 bg-gray-200 rounded-[4px] animate-pulse" />
          </div>
          
          {/* Tags */}
          <div className="flex gap-2">
            <div className="h-5 w-16 bg-gray-200 rounded-[6px] animate-pulse" />
            <div className="h-5 w-20 bg-gray-200 rounded-[6px] animate-pulse" />
          </div>
          
          {/* Price */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-6 w-24 bg-gray-200 rounded-[6px] animate-pulse" />
              <div className="h-4 w-20 bg-gray-200 rounded-[6px] animate-pulse" />
            </div>
            <div className="h-3 w-28 bg-gray-200 rounded-[4px] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  )
}

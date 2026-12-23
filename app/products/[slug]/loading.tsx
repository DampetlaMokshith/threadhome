import Navbar from '@/components/layout/navbar'

export default function ProductPageLoading() {
  return (
    <div className="min-h-screen bg-white font-switzer">
      <Navbar />

      <main className="pt-4 sm:pt-6 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Desktop Breadcrumb Skeleton */}
          <div className="hidden sm:flex items-center gap-2 mb-5">
            <div className="h-3.5 w-12 bg-[#f5f3f0] rounded-[5px] animate-pulse" />
            <div className="h-3 w-2 bg-[#f5f3f0]/60 rounded-full" />
            <div className="h-3.5 w-24 bg-[#f5f3f0] rounded-[5px] animate-pulse" />
            <div className="h-3 w-2 bg-[#f5f3f0]/60 rounded-full" />
            <div className="h-3.5 w-44 bg-[#e7e5e0]/80 rounded-[5px] animate-pulse" />
          </div>

          {/* Mobile Top Title + Back Arrow Skeleton */}
          <div className="lg:hidden mb-4 flex items-start gap-2.5">
            <div className="size-8 rounded-full bg-[#f5f3f0] animate-pulse shrink-0 mt-0.5" />
            <div className="flex-1 space-y-2">
              <div className="h-6 w-full bg-[#e7e5e0] rounded-[7px] animate-pulse" />
              <div className="h-6 w-2/3 bg-[#e7e5e0] rounded-[7px] animate-pulse" />
            </div>
          </div>

          {/* Top Product Section */}
          <div className="flex flex-col gap-5 sm:gap-6 lg:grid lg:grid-cols-2 lg:gap-12 mb-10">
            {/* Left: Image Carousel Skeleton */}
            <div className="w-full space-y-3.5">
              <div className="relative w-full aspect-square sm:aspect-[5/4] rounded-[22px] bg-[#fafaf9] overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-[#f5f3f0]/60 via-white/70 to-[#f5f3f0]/60 bg-[length:200%_100%] animate-shimmer" />
              </div>

              <div className="flex items-center justify-center lg:justify-start gap-2.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="size-14 sm:size-16 rounded-[12px] bg-[#f5f3f0]/90 animate-pulse shrink-0"
                  />
                ))}
              </div>
            </div>

            {/* Right: Product Actions & Info Skeleton */}
            <div className="w-full flex flex-col gap-5">
              {/* Desktop Tags + Title */}
              <div className="hidden lg:flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-20 bg-[#f5f3f0] rounded-full animate-pulse" />
                  <div className="h-6 w-16 bg-[#f5f3f0] rounded-full animate-pulse" />
                </div>
                <div className="space-y-2.5">
                  <div className="h-8 w-full bg-[#e7e5e0] rounded-[8px] animate-pulse" />
                  <div className="h-8 w-4/5 bg-[#e7e5e0] rounded-[8px] animate-pulse" />
                </div>
              </div>

              {/* Brand / Category & Rating Row */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-24 bg-[#f5f3f0] rounded-[5px] animate-pulse" />
                  <div className="h-4 w-28 bg-[#f5f3f0] rounded-[5px] animate-pulse" />
                </div>
                <div className="h-4 w-24 bg-[#f5f3f0] rounded-[5px] animate-pulse" />
              </div>

              {/* Price + Actual Price + Off Tag */}
              <div className="flex items-baseline gap-3">
                <div className="h-9 w-32 bg-[#e7e5e0] rounded-[8px] animate-pulse" />
                <div className="h-5 w-20 bg-[#f5f3f0] rounded-[6px] animate-pulse" />
                <div className="h-6 w-20 bg-[#f5f3f0] rounded-full animate-pulse" />
              </div>

              {/* Stepper + Swipe to Add to Cart + Wishlist */}
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="hidden sm:block h-11 w-28 bg-[#f5f3f0] rounded-[10px] animate-pulse shrink-0" />
                <div className="h-11 flex-1 bg-[#e7e5e0] rounded-[10px] animate-pulse" />
                <div className="size-11 bg-[#f5f3f0] rounded-[10px] animate-pulse shrink-0" />
              </div>

              {/* Service Highlights */}
              <div className="grid grid-cols-3 gap-3 py-1">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 rounded-[14px] bg-[#fafaf9] animate-pulse"
                  />
                ))}
              </div>

              {/* 2 Delivery / Support Accordions */}
              <div className="space-y-2.5">
                <div className="h-12 w-full rounded-[14px] bg-[#fafaf9] animate-pulse" />
                <div className="h-12 w-full rounded-[14px] bg-[#fafaf9] animate-pulse" />
              </div>
            </div>
          </div>

          {/* Price History Section Skeleton */}
          <div className="h-48 w-full rounded-[22px] bg-[#fafaf9] animate-pulse mb-10" />
        </div>
      </main>
    </div>
  )
}

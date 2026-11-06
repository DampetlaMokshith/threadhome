import Navbar from '@/components/layout/navbar'

export default function ProductPageLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      
      {/* Main content with proper padding to account for fixed headers */}
      <main className="pt-[140px] pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 mb-12">
            {/* Left Side - Image Carousel Skeleton */}
            <div className="w-full">
              <div className="space-y-3">
                {/* Main Image */}
                <div className="w-full aspect-square bg-gray-200 rounded-[10px] animate-pulse" />
                
                {/* Thumbnails */}
                <div className="flex gap-2 h-20">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="w-20 h-20 bg-gray-200 rounded-[10px] animate-pulse" />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Side - Product Info Skeleton */}
            <div className="w-full space-y-6">
              {/* Category and Rating */}
              <div className="flex items-center gap-4">
                <div className="h-5 w-24 bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-5 w-32 bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-5 w-32 bg-gray-200 rounded-[6px] animate-pulse" />
              </div>

              {/* Title */}
              <div className="space-y-2">
                <div className="h-8 w-full bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-8 w-3/4 bg-gray-200 rounded-[6px] animate-pulse" />
              </div>

              {/* Price */}
              <div className="flex items-center gap-4">
                <div className="h-10 w-32 bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-6 w-24 bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-6 w-28 bg-gray-200 rounded-[6px] animate-pulse" />
              </div>

              {/* Short Description */}
              <div className="space-y-2">
                <div className="h-4 w-full bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-4 w-full bg-gray-200 rounded-[6px] animate-pulse" />
                <div className="h-4 w-2/3 bg-gray-200 rounded-[6px] animate-pulse" />
              </div>

              {/* Quantity and Add to Cart */}
              <div className="flex gap-4">
                <div className="h-12 w-32 bg-gray-200 rounded-[10px] animate-pulse" />
                <div className="h-12 flex-1 bg-gray-200 rounded-[10px] animate-pulse" />
                <div className="h-12 w-12 bg-gray-200 rounded-[10px] animate-pulse" />
              </div>

              {/* Features Icons */}
              <div className="grid grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-16 bg-gray-200 rounded-[10px] animate-pulse" />
                ))}
              </div>

              {/* Accordions */}
              <div className="space-y-2">
                <div className="h-12 bg-gray-200 rounded-[10px] animate-pulse" />
                <div className="h-12 bg-gray-200 rounded-[10px] animate-pulse" />
              </div>
            </div>
          </div>

          {/* Tabs Skeleton */}
          <div className="mt-12">
            <div className="flex gap-8 border-b">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-10 w-24 bg-gray-200 rounded-[8px] animate-pulse" />
              ))}
            </div>

            {/* Content Skeleton */}
            <div className="mt-8 space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-[10px] animate-pulse" />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

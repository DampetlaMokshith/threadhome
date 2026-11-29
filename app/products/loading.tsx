import Navbar from '@/components/layout/navbar'
import ProductCardSkeleton from '@/components/product/product-card-skeleton'

export default function ProductsLoading() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar without explicit props - it will handle auth state internally */}
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12">
        {/* Page Header Skeleton */}
        <div className="mb-8 sm:mb-12 space-y-3">
          <div className="h-10 w-64 bg-gray-200 rounded-[10px] animate-pulse" />
        </div>

        {/* Products Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          {[...Array(8)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </main>
    </div>
  )
}


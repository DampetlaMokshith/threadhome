import Navbar from '@/components/layout/navbar'
import ProductCardSkeleton from '@/components/product/product-card-skeleton'

export default function BrandDetailLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-4 w-40 bg-[#f5f3f0] rounded-[6px] animate-pulse mb-4" />
          <div className="h-9 w-36 bg-[#f5f3f0] rounded-[8px] animate-pulse mb-8" />

          <div className="mb-12 border-b border-gray-200 pb-8">
            <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-[16px] bg-[#f5f3f0] animate-pulse shrink-0" />
              <div className="flex-1 space-y-3 w-full">
                <div className="h-9 w-48 bg-[#f5f3f0] rounded-[10px] animate-pulse" />
                <div className="h-4 w-full max-w-2xl bg-[#f5f3f0]/80 rounded-[6px] animate-pulse" />
                <div className="h-4 w-2/3 max-w-xl bg-[#f5f3f0]/80 rounded-[6px] animate-pulse" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 lg:gap-10">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

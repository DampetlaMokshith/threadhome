import Navbar from '@/components/layout/navbar'
import ProductCardSkeleton from '@/components/product/product-card-skeleton'

export default function BrandDetailLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="hidden md:block h-4 w-40 bg-[#f5f3f0] rounded-[6px] animate-pulse mb-6" />
          <div className="md:hidden h-8 w-36 bg-[#f5f3f0] rounded-[8px] animate-pulse mb-5" />

          <div className="mb-8 sm:mb-10 rounded-[22px] bg-[#fafaf9] p-5 sm:p-7 lg:p-8">
            <div className="flex flex-col lg:grid lg:grid-cols-12 lg:items-center gap-5 lg:gap-10">
              <div className="lg:col-span-4 lg:order-2 flex lg:justify-end">
                <div className="w-full sm:w-64 lg:w-full lg:max-w-[260px] h-24 sm:h-28 lg:h-32 rounded-[16px] bg-white animate-pulse" />
              </div>
              <div className="lg:col-span-8 lg:order-1 space-y-3 w-full">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-40 bg-[#e7e5e0] rounded-[8px] animate-pulse" />
                  <div className="h-5 w-24 bg-white rounded-full animate-pulse" />
                </div>
                <div className="h-4 w-full max-w-2xl bg-[#e7e5e0]/70 rounded-[6px] animate-pulse" />
                <div className="h-4 w-2/3 max-w-xl bg-[#e7e5e0]/70 rounded-[6px] animate-pulse" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

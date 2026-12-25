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

          <div className="mb-8 sm:mb-10 rounded-[22px] bg-[#fafaf9] p-4 sm:p-7 lg:p-8">
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 lg:grid-cols-12 lg:gap-x-10 lg:gap-y-0">
              <div className="lg:col-span-8 lg:row-start-1 flex items-center gap-2.5">
                <div className="h-8 w-32 sm:w-40 bg-[#e7e5e0] rounded-[8px] animate-pulse" />
                <div className="h-5 w-7 bg-[#e7e5e0]/70 rounded-[6px] animate-pulse" />
              </div>
              <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 flex justify-end">
                <div className="w-24 h-16 sm:w-28 sm:h-20 lg:w-full lg:max-w-[260px] lg:h-32 rounded-[12px] lg:rounded-[16px] bg-white animate-pulse" />
              </div>
              <div className="col-span-2 lg:col-span-8 lg:row-start-2 space-y-2 lg:mt-3">
                <div className="h-4 w-full max-w-2xl bg-[#e7e5e0]/70 rounded-[6px] animate-pulse" />
                <div className="h-4 w-2/3 max-w-xl bg-[#e7e5e0]/70 rounded-[6px] animate-pulse" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

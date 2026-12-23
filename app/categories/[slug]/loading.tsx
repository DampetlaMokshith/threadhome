import Navbar from '@/components/layout/navbar'
import ProductCardSkeleton from '@/components/product/product-card-skeleton'

export default function CategoryDetailLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="hidden md:block h-4 w-44 bg-[#f5f3f0] rounded-[6px] animate-pulse mb-6" />
          <div className="md:hidden h-8 w-40 bg-[#f5f3f0] rounded-[8px] animate-pulse mb-5" />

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

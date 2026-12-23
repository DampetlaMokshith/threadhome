import Navbar from '@/components/layout/navbar'

export default function CategoriesLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12 space-y-3">
            <div className="h-9 w-56 bg-[#f5f3f0] rounded-[10px] animate-pulse" />
            <div className="h-4 w-80 max-w-full bg-[#f5f3f0]/80 rounded-[6px] animate-pulse" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col h-full">
                <div className="relative aspect-[16/10] sm:aspect-[5/4] w-full rounded-[22px] bg-[#fafaf9] overflow-hidden shrink-0">
                  <div className="absolute inset-0 bg-gradient-to-r from-[#f5f3f0]/70 via-white/80 to-[#f5f3f0]/70 bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div className="pt-3.5 px-1 pb-1 flex-1 flex flex-col gap-1.5">
                  <div className="h-5 w-32 bg-[#e7e5e0] rounded-[6px] animate-pulse" />
                  <div className="space-y-1.5 min-h-[2.45rem]">
                    <div className="h-3.5 w-full bg-[#e7e5e0]/80 rounded-[4px] animate-pulse" />
                    <div className="h-3.5 w-2/3 bg-[#e7e5e0]/80 rounded-[4px] animate-pulse" />
                  </div>
                  <div className="mt-auto pt-2 h-4 w-28 bg-[#e7e5e0] rounded-[4px] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

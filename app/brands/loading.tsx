import Navbar from '@/components/layout/navbar'

export default function BrandsLoading() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main className="pt-8 sm:pt-10 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12 space-y-3">
            <div className="h-9 w-48 bg-[#f5f3f0] rounded-[10px] animate-pulse" />
            <div className="h-4 w-72 bg-[#f5f3f0]/80 rounded-[6px] animate-pulse" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-[20px] bg-[#f5f3f0] border border-black/[0.05] p-3.5 sm:p-4 flex flex-col justify-between"
              >
                <div className="relative aspect-[16/10] w-full rounded-[14px] bg-white border border-black/[0.04] overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-white via-[#f5f3f0]/60 to-white bg-[length:200%_100%] animate-shimmer" />
                </div>
                <div className="pt-3.5 px-1 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-5 w-24 bg-white rounded-[6px] animate-pulse" />
                    <div className="size-8 rounded-full bg-white animate-pulse shrink-0" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-full bg-white/80 rounded-[4px] animate-pulse" />
                    <div className="h-3.5 w-2/3 bg-white/80 rounded-[4px] animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

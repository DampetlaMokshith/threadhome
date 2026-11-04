'use client'

import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import PlushTile from '@/components/originkit/ui/plush-tile-custom-style'

export default function TDPage() {
  return (
    <div className="min-h-screen bg-black text-white font-switzer flex flex-col">
      <Navbar />
      <main className="flex-1 pt-6 sm:pt-8 pb-8 flex flex-col items-center justify-center relative">
        <div className="w-full h-[calc(100vh-140px)] min-h-[550px] relative overflow-hidden flex items-center justify-center">
          <PlushTile image={{ alt: 'TD', src: '/td.jpeg' }} />
        </div>
      </main>
      <Footer />
    </div>
  )
}

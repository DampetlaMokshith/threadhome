import Link from 'next/link'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { Button } from '@/components/ui/button'
import PlugSocket from '@/components/ui/plug-socket'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white font-switzer">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 sm:py-16 text-center">
        <div className="flex w-full items-center justify-center mb-4 sm:mb-6">
          <PlugSocket
            className="w-[220px] sm:w-[280px]"
            aria-label="A wall socket, and a plug lying on the floor at the end of its cord"
          />
        </div>
        <span className="type-body-12 px-2.5 py-0.5 rounded-full bg-neutral-100 text-neutral-700 mb-3 tabular-nums">
          404
        </span>
        <h1 className="type-h2 text-foreground mb-2">
          Page <span className="text-[#75736e]">Not Found</span>
        </h1>
        <p className="type-body text-[#75736e] max-w-md mb-7">
          Looks like this page is unplugged. It may have been moved or doesn&apos;t exist.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            asChild
            className="rounded-[10px] bg-[#27272a] text-white hover:bg-[#3f3f46] px-6 h-10 font-medium cursor-pointer transition-all active:scale-[0.98]"
          >
            <Link href="/">Return Home</Link>
          </Button>
          <Button
            asChild
            className="rounded-[10px] bg-neutral-100 text-foreground hover:bg-neutral-200 border-0 px-5 h-10 font-medium cursor-pointer transition-all active:scale-[0.98]"
          >
            <Link href="/products">Browse Products</Link>
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  )
}

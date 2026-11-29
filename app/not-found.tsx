import Link from 'next/link'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="type-h2 text-foreground mb-4">404</h1>
        <h2 className="type-title text-foreground mb-2">Page Not Found</h2>
        <p className="type-body text-gray-600 max-w-md mb-8">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Button asChild>
          <Link href="/" className="type-link font-medium">
            Return Home
          </Link>
        </Button>
      </main>
      <Footer />
    </div>
  )
}

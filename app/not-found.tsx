import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <h1 className="type-h1 text-foreground mb-4">404</h1>
      <h2 className="type-title text-foreground mb-2">Page Not Found</h2>
      <p className="type-body text-gray-600 max-w-md mb-8">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Button asChild>
        <Link href="/" className="type-link font-medium">
          Return Home
        </Link>
      </Button>
    </div>
  )
}


'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { Skiper30 } from '@/components/ui/skiper-ui/skiper30'
import { Globe } from '@/components/ui/globe'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ArrowRight, Instagram, Twitter, Facebook, Youtube } from 'lucide-react'
import { fetchSanity } from '@/sanity/lib/fetch'

interface Brand {
  _id: string
  name: string
  slug: { current: string }
}

interface Category {
  _id: string
  name: string
  slug: { current: string }
}

interface Product {
  _id: string
  title: string
  slug: { current: string }
}

interface FooterProps {
  showProductCatalog?: boolean
}

export default function Footer({ showProductCatalog = false }: FooterProps) {
  const [email, setEmail] = useState('')
  const [brands, setBrands] = useState<Brand[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [brandsData, categoriesData, productsData] = await Promise.all([
          fetchSanity<Brand[]>(`*[_type == "brand" && isFeatured == true] | order(name asc) [0...6] {
            _id,
            name,
            "slug": slug.current
          }`),
          fetchSanity<Category[]>(`*[_type == "category"] | order(name asc) [0...6] {
            _id,
            name,
            "slug": slug.current
          }`),
          fetchSanity<Product[]>(`*[_type == "productContent" && isActive == true] | order(isFeatured desc, publishedAt desc) [0...6] {
            _id,
            "title": coalesce(customTitle, shopifyProduct->store.title),
            "slug": slug.current
          }`)
        ])
        setBrands(brandsData)
        setCategories(categoriesData)
        setProducts(productsData)
      } catch (error) {
        if (process.env.NODE_ENV === 'development') console.error('Error fetching footer data:', error)
      }
    }

    fetchData()
  }, [])

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    // Handle email subscription
    setEmail('')
  }

  return (
    <footer className="bg-white text-foreground">
      {/* Product Images Catalog Section - Only shown on homepage */}
      {showProductCatalog && (
        <div className="relative">
          <div className="text-center py-12">
            <h2 className="type-h2 text-foreground">
              Product Images Catalog
            </h2>
          </div>
          
          {/* Parallax Scroll Component */}
          <div className="relative">
            <Skiper30 />
          </div>
        </div>
      )}

      {/* Footer Links Section */}
      <div className="border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
            {/* Left Side - Stay in Know */}
            <div className="space-y-6">
              <div>
                <h3 className="type-title text-foreground mb-2">Stay in the know</h3>
                <p className="type-small-body-14 text-gray-600">
                  Subscribe to get special offers, free giveaways, and updates.
                </p>
              </div>

              {/* Email Input */}
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className=" w-96 h-12 border-gray-300 focus:border-black"
                  required
                />
                <Button 
                  type="submit" 
                  size="icon"
                  className="h-12 w-12 flex-shrink-0"
                >
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </form>

              {/* Globe Component */}
              <div className="relative flex max-w-lg items-center justify-center overflow-hidden border bg-white px-6 py-10 sm:px-10 md:px-16 lg:px-20 min-h-[260px] sm:min-h-[300px] md:min-h-[360px] mx-auto lg:mx-0">
                <span className="pointer-events-none absolute top-2 sm:top-4 md:top-6 z-0 bg-gradient-to-b from-black to-gray-300/80 bg-clip-text text-center text-5xl sm:text-6xl md:text-7xl leading-none font-semibold whitespace-pre-wrap text-transparent">
                  ACROSS
                </span>
                <Globe className="absolute inset-0 z-10 translate-y-5 sm:translate-y-7" />
                <div className="pointer-events-none absolute inset-0 h-full bg-[radial-gradient(circle_at_50%_200%,rgba(0,0,0,0.2),rgba(255,255,255,0))] z-20" />
              </div>
            </div>

            {/* Right Side - 4 Columns */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-8">
              {/* All Products */}
              <div>
                <h3 className="type-link text-foreground mb-4">All Products</h3>
                <ul className="space-y-2">
                  {products.map((product) => (
                    <li key={product._id}>
                      <Link 
                        href={`/products/${product.slug}`} 
                        className="type-small-body-14 text-gray-400 hover:text-black transition-colors line-clamp-1"
                      >
                        {product.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Brands */}
              <div>
                <h3 className="type-link text-foreground mb-4">Brands</h3>
                <ul className="space-y-2">
                  {brands.map((brand) => (
                    <li key={brand._id}>
                      <Link 
                        href={`/brands/${brand.slug}`} 
                        className="type-small-body-14 text-gray-400 hover:text-black transition-colors"
                      >
                        {brand.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Categories */}
              <div>
                <h3 className="type-link text-foreground mb-4">Categories</h3>
                <ul className="space-y-2">
                  {categories.map((category) => (
                    <li key={category._id}>
                      <Link 
                        href={`/categories/${category.slug}`} 
                        className="type-small-body-14 text-gray-400 hover:text-black transition-colors"
                      >
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Account */}
              <div>
                <h3 className="type-link text-foreground mb-4">Account</h3>
                <ul className="space-y-2">
                  <li>
                    <Link href="/wishlist" className="type-small-body-14 text-gray-400 hover:text-black transition-colors">
                      Wishlist
                    </Link>
                  </li>
                  <li>
                    <Link href="/cart" className="type-small-body-14 text-gray-400 hover:text-black transition-colors">
                      Cart
                    </Link>
                  </li>
                  <li>
                    <Link href="/orders" className="type-small-body-14 text-gray-400 hover:text-black transition-colors">
                      My Orders
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Company */}
              <div>
                <h3 className="type-link text-foreground mb-4">Company</h3>
                <ul className="space-y-2">
                  <li>
                    <Link href="/about" className="type-small-body-14 text-gray-400 hover:text-black transition-colors">
                      About Us
                    </Link>
                  </li>
                  <li>
                    <Link href="/about#contact" className="type-small-body-14 text-gray-400 hover:text-black transition-colors">
                      Contact
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Social */}
              <div>
                <h3 className="type-link text-foreground mb-4">Social</h3>
                <ul className="space-y-2">
                  <li>
                    <Link 
                      href="https://instagram.com" 
                      target="_blank"
                      className="type-small-body-14 text-gray-400 hover:text-black transition-colors flex items-center gap-2"
                    >
                      <Instagram className="h-4 w-4" />
                      Instagram
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="https://twitter.com" 
                      target="_blank"
                      className="type-small-body-14 text-gray-400 hover:text-black transition-colors flex items-center gap-2"
                    >
                      <Twitter className="h-4 w-4" />
                      Twitter
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="https://facebook.com" 
                      target="_blank"
                      className="type-small-body-14 text-gray-400 hover:text-black transition-colors flex items-center gap-2"
                    >
                      <Facebook className="h-4 w-4" />
                      Facebook
                    </Link>
                  </li>
                  <li>
                    <Link 
                      href="https://youtube.com" 
                      target="_blank"
                      className="type-small-body-14 text-gray-400 hover:text-black transition-colors flex items-center gap-2"
                    >
                      <Youtube className="h-4 w-4" />
                      Youtube
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section - Large ThreadHome Text */}
      <section className="relative w-full overflow-hidden text-center text-white flex items-center justify-center mx-auto pointer-events-none">
        <div className="text-[4.5rem] tracking-tighter sm:text-[10rem] md:text-[12rem] lg:text-[15rem] leading-[1] font-semibold duration-200 -mb-[2%] sm:-mb-[2%] ease-in-out drop-shadow-xl whitespace-nowrap">
          ThreadHome
        </div>
        <div className="bg-gradient-to-b from-transparent via-white to-white h-[10%] w-full absolute bottom-0 left-0 z-20"></div>
      </section>
    </footer>
  )
}

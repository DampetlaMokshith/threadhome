'use client'

import { useId, useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { SearchIcon, ShoppingCart, Heart } from 'lucide-react'
import type { User as SupabaseUser } from '@supabase/supabase-js'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SignInModal } from '@/components/auth/sign-in-modal'
import { SignUpModal } from '@/components/auth/sign-up-modal'
import { SignOutDialog } from '@/components/auth/sign-out-dialog'
import { SearchDialog } from '@/components/search-dialog'
import { CabinetIcon } from '@/components/icons/cabinet-icon'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { getWishlistCount } from '@/lib/supabase/wishlist'
import { getCartCount } from '@/lib/supabase/cart'

// Navigation links
const navigationLinks = [
  { href: '/', label: 'Home' },
  { href: '/products', label: 'Products' },
  { href: '/brands', label: 'Brands' },
  { href: '/categories', label: 'Categories' },
  { href: '/about', label: 'About Us' },
]

export default function Navbar() {
  const id = useId()
  const pathname = usePathname()
  const router = useRouter()
  const [signInOpen, setSignInOpen] = useState(false)
  const [signUpOpen, setSignUpOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [dynamicWishlistCount, setDynamicWishlistCount] = useState(0)
  const [dynamicCartCount, setDynamicCartCount] = useState(0)
  const supabase = createClient()
  const isStudioPage = pathname.startsWith('/studio')

  // Check for user session
  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      setLoading(false)
    }

    getUser()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => {
      subscription.unsubscribe()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keyboard shortcut for search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Load wishlist and cart counts from Supabase
  useEffect(() => {
    const loadCounts = async () => {
      if (!user) {
        setDynamicWishlistCount(0)
        setDynamicCartCount(0)
        return
      }

      try {
        const [wishlistCount, cartCount] = await Promise.all([
          getWishlistCount(),
          getCartCount()
        ])
        setDynamicWishlistCount(wishlistCount)
        setDynamicCartCount(cartCount)
      } catch (error) {
        console.error('Error loading counts:', error)
      }
    }

    loadCounts()

    // Listen for updates
    const handleWishlistUpdate = () => loadCounts()
    const handleCartUpdate = () => loadCounts()

    window.addEventListener('wishlistUpdated', handleWishlistUpdate)
    window.addEventListener('cartUpdated', handleCartUpdate)

    return () => {
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate)
      window.removeEventListener('cartUpdated', handleCartUpdate)
    }
  }, [user])

  // Handle scroll lock when dropdown is open
  useEffect(() => {
    if (dropdownOpen) {
      // Don't lock scroll, just keep it functional
      document.body.style.overflow = 'auto'
      document.body.style.paddingRight = '0px'
    }
    return () => {
      document.body.style.overflow = 'auto'
      document.body.style.paddingRight = '0px'
    }
  }, [dropdownOpen])

  // Get user initials for fallback avatar
  const getUserInitial = () => {
    if (!user) return '?'
    
    // Check for metadata from sign-up form
    if (user.user_metadata?.first_name) {
      return user.user_metadata.first_name.charAt(0).toUpperCase()
    }
    if (user.user_metadata?.full_name) {
      return user.user_metadata.full_name.charAt(0).toUpperCase()
    }
    if (user.user_metadata?.name) {
      return user.user_metadata.name.charAt(0).toUpperCase()
    }
    if (user.email) {
      return user.email.charAt(0).toUpperCase()
    }
    return '?'
  }

  // Get user profile picture (prioritize Google avatar)
  const getUserAvatar = () => {
    // Google OAuth provides avatar_url or picture
    if (user?.user_metadata?.avatar_url) {
      return user.user_metadata.avatar_url
    }
    if (user?.user_metadata?.picture) {
      return user.user_metadata.picture
    }
    // Email/password users won't have a picture, return null to show initials
    return null
  }

  const handleSignOut = async () => {
    try {
      await fetch('/auth/signout', { method: 'POST' })
      setUser(null)
      toast.success("Signed out successfully", {
        description: "You have been logged out of your account",
      })
      router.refresh()
    } catch {
      toast.error("Sign out failed", {
        description: "An error occurred while signing out",
      })
    }
  }

  return (
    <header 
      className="fixed left-0 right-0 z-50 border-b bg-white"
      style={{ top: isStudioPage ? '0' : '40px' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
        {/* Logo with Mobile Menu */}
        <div className="flex items-center gap-3">
          {/* Mobile menu trigger - Left of Logo */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                className="group size-8 md:hidden"
                variant="ghost"
                size="icon"
                aria-label="Toggle menu"
              >
                <svg
                  className="pointer-events-none"
                  width={16}
                  height={16}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4 12L20 12"
                    className="origin-center -translate-y-[7px] transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] group-aria-expanded:translate-x-0 group-aria-expanded:translate-y-0 group-aria-expanded:rotate-[315deg]"
                  />
                  <path
                    d="M4 12H20"
                    className="origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.8)] group-aria-expanded:rotate-45"
                  />
                  <path
                    d="M4 12H20"
                    className="origin-center translate-y-[7px] transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] group-aria-expanded:translate-y-0 group-aria-expanded:rotate-[135deg]"
                  />
                </svg>
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-48 p-1 md:hidden">
              <NavigationMenu className="max-w-none *:w-full">
                <NavigationMenuList className="flex-col items-start gap-0 md:gap-2">
                  {navigationLinks.map((link, index) => (
                    <NavigationMenuItem key={index} className="w-full">
                      <NavigationMenuLink asChild>
                        <Link
                          href={link.href}
                          className="type-link block py-2 px-3 hover:bg-gray-100 transition-colors"
                        >
                          {link.label}
                        </Link>
                      </NavigationMenuLink>
                    </NavigationMenuItem>
                  ))}
                  <NavigationMenuItem
                    className="w-full"
                    role="presentation"
                    aria-hidden="true"
                  >
                    <div
                      role="separator"
                      aria-orientation="horizontal"
                      className="bg-border -mx-1 my-1 h-px"
                    ></div>
                  </NavigationMenuItem>
                  
                  {!user ? (
                    <>
                      <NavigationMenuItem className="w-full">
                        <Button 
                          onClick={() => setSignInOpen(true)}
                          variant="ghost" 
                          className="w-full justify-start h-auto py-2 px-3 font-normal hover:bg-gray-100"
                        >
                          Sign In
                        </Button>
                      </NavigationMenuItem>
                      <NavigationMenuItem className="w-full">
                        <Button 
                          onClick={() => setSignUpOpen(true)}
                          size="sm" 
                          className="mt-0.5 w-full"
                        >
                          Sign Up
                        </Button>
                      </NavigationMenuItem>
                    </>
                  ) : (
                    <>
                      <NavigationMenuItem className="w-full">
                        <NavigationMenuLink asChild>
                          <Link
                            href="/orders"
                            className="type-link block py-2 px-3 hover:bg-gray-100 transition-colors"
                          >
                            My orders
                          </Link>
                        </NavigationMenuLink>
                      </NavigationMenuItem>
                      <NavigationMenuItem className="w-full">
                        <Button 
                          onClick={() => setSignOutOpen(true)}
                          variant="ghost" 
                          className="w-full justify-start h-auto py-2 px-3 font-normal text-red-600 hover:bg-red-50"
                        >
                          Sign Out
                        </Button>
                      </NavigationMenuItem>
                    </>
                  )}
                </NavigationMenuList>
              </NavigationMenu>
            </PopoverContent>
          </Popover>

          <Link 
            href="/" 
            className="flex items-center gap-2 text-black hover:opacity-80 transition-opacity"
          >
            <CabinetIcon className="size-6 shrink-0 text-black" color="currentColor" doorColor="#939393" />
            <h1 className="type-title text-xl font-medium whitespace-nowrap text-foreground">ThreadHome</h1>
          </Link>
        </div>

        {/* Center - Desktop Navigation */}
        <NavigationMenu className="max-md:hidden">
          <NavigationMenuList className="gap-1">
            {navigationLinks.map((link, index) => {
              const isActive = pathname === link.href
              return (
                <NavigationMenuItem key={index}>
                  <NavigationMenuLink asChild>
                    <Link
                      href={link.href}
                      className={`type-link relative px-3 py-2 transition-colors hover:text-black ${
                        isActive ? 'text-black' : 'text-gray-600'
                      }`}
                      suppressHydrationWarning
                    >
                      {link.label}
                      {isActive && (
                        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-black" suppressHydrationWarning />
                      )}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )
            })}
          </NavigationMenuList>
        </NavigationMenu>

        {/* Right side - Actions */}
        <div className="flex items-center gap-4">
          {/* Search form - Desktop */}
          <div className="bg-white relative max-md:hidden cursor-pointer" onClick={() => setSearchOpen(true)}>
            <Input
              id={id}
              value=""
              readOnly
              className="h-9 w-56 lg:w-64 ps-9 pe-16 border-gray-300 focus:border-black cursor-pointer"
              placeholder="Search products..."
              type="text"
            />
            <div className="text-gray-400 pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3">
              <SearchIcon size={16} />
            </div>
            <div className="text-gray-400 pointer-events-none absolute inset-y-0 end-0 flex items-center justify-center pe-3">
              <kbd className="type-link-12 bg-gray-100 px-1.5 py-0.5 border border-gray-300">
                Ctrl+K
              </kbd>
            </div>
          </div>

          {/* Search icon - Mobile */}
          <Button
            onClick={() => setSearchOpen(true)}
            variant="ghost"
            size="icon"
            className="md:hidden h-9 w-9"
            aria-label="Search"
          >
            <SearchIcon size={18} />
          </Button>

          <div className="flex items-center gap-2">
          {/* Wishlist */}
          <div>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative h-9 w-9"
            >
              <Link href="/wishlist" aria-label="Wishlist">
                <Heart size={18} />
                {dynamicWishlistCount > 0 && (
                  <span className="type-body-12 absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-[10px] text-white">
                    {dynamicWishlistCount > 9 ? '9+' : dynamicWishlistCount}
                  </span>
                )}
              </Link>
            </Button>
          </div>

          {/* Cart */}
          <div>
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="relative h-9 w-9"
            >
              <Link href="/cart" aria-label="Shopping cart">
                <ShoppingCart size={18} />
                {dynamicCartCount > 0 && (
                  <span className="type-body-12 absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-[10px] text-white">
                    {dynamicCartCount > 9 ? '9+' : dynamicCartCount}
                  </span>
                )}
              </Link>
            </Button>
          </div>
          </div>

         
          {loading ? (
            // Show placeholder during loading
            <div className="h-9 w-9 rounded-full bg-gray-200 animate-pulse max-md:hidden" />
          ) : !user ? (
            <div className="flex items-center gap-2 max-md:hidden">
              <Button 
                onClick={() => setSignInOpen(true)}
                variant="ghost" 
                size="sm" 
                className="text-sm h-9"
              >
                Sign In
              </Button>
              <Button 
                onClick={() => setSignUpOpen(true)}
                size="sm" 
                className="text-sm h-9"
              >
                Sign Up
              </Button>
            </div>
          ) : (
            <DropdownMenu onOpenChange={setDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-9 w-9 max-md:hidden p-0 overflow-hidden"
                  aria-label="User menu"
                >
                  {getUserAvatar() ? (
                    <Image 
                      src={getUserAvatar()!} 
                      alt="Profile"
                      width={36}
                      height={36}
                      className="w-full h-full object-cover rounded-full"
                      unoptimized
                      priority
                    />
                  ) : (
                    <div className="w-full h-full rounded-full bg-black text-white flex items-center justify-center text-sm font-semibold">
                      {getUserInitial()}
                    </div>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto">
                <div className="px-2 py-1.5 text-sm font-medium">
                  {user.email}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/orders" className="cursor-pointer">
                    My orders
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setSignOutOpen(true)} className="cursor-pointer text-red-600">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        </div>
      </div>

      {/* Auth Modals */}
      <SignInModal 
        open={signInOpen} 
        onOpenChange={setSignInOpen}
        onSwitchToSignUp={() => {
          setSignInOpen(false)
          setTimeout(() => setSignUpOpen(true), 100)
        }}
      />
      <SignUpModal 
        open={signUpOpen} 
        onOpenChange={setSignUpOpen}
        onSwitchToSignIn={() => {
          setSignUpOpen(false)
          setTimeout(() => setSignInOpen(true), 100)
        }}
      />
      <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} onConfirm={handleSignOut} />
      
      {/* Search Dialog */}
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  )
}

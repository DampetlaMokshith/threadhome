'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ShoppingCart01Icon,
  UserAccountIcon,
  Menu01Icon,
  Cancel01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import type { User as SupabaseUser } from '@supabase/supabase-js'

import { Button } from '@/components/ui/button'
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
import PulseHeart from '@/components/PulseHeart'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { getWishlistCount } from '@/lib/supabase/wishlist'
import { getCartCount } from '@/lib/supabase/cart'

// Navigation links matching user requirement (Home moved to left logo pill)
const navigationLinks = [
  { href: '/products', label: 'Products' },
  { href: '/brands', label: 'Brands' },
  { href: '/categories', label: 'Categories' },
  { href: '/about', label: 'About Us' },
]

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [signInOpen, setSignInOpen] = useState(false)
  const [signUpOpen, setSignUpOpen] = useState(false)
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [, setDropdownOpen] = useState(false)
  const [dynamicWishlistCount, setDynamicWishlistCount] = useState(0)
  const [dynamicCartCount, setDynamicCartCount] = useState(0)
  const supabase = createClient()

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

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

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
        if (process.env.NODE_ENV === 'development') console.error('Error loading counts:', error)
      }
    }

    loadCounts()

    const handleWishlistUpdate = () => loadCounts()
    const handleCartUpdate = () => loadCounts()
    const handleOpenSignIn = () => setSignInOpen(true)

    window.addEventListener('wishlistUpdated', handleWishlistUpdate)
    window.addEventListener('cartUpdated', handleCartUpdate)
    window.addEventListener('openSignIn', handleOpenSignIn)

    return () => {
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate)
      window.removeEventListener('cartUpdated', handleCartUpdate)
      window.removeEventListener('openSignIn', handleOpenSignIn)
    }
  }, [user])

  // Get user initials for fallback avatar
  const getUserInitial = () => {
    if (!user) return '?'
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

  // Get user profile picture
  const getUserAvatar = () => {
    if (user?.user_metadata?.avatar_url) {
      return user.user_metadata.avatar_url
    }
    if (user?.user_metadata?.picture) {
      return user.user_metadata.picture
    }
    return null
  }

  const handleSignOut = async () => {
    try {
      await fetch('/auth/signout', { method: 'POST' })
      setUser(null)
      toast.success('Signed out successfully', {
        description: 'You have been logged out of your account',
      })
      router.refresh()
    } catch {
      toast.error('Sign out failed', {
        description: 'An error occurred while signing out',
      })
    }
  }

  return (
    <header className="sticky top-0 z-50 py-2.5 font-switzer select-none">
      {/* Progressive Blur Layer (Kobbe.io Replica) */}
      <div className="progressive-blur-top" aria-hidden="true">
        <div></div>
        <div></div>
        <div></div>
        <div></div>
        <div></div>
        <div></div>
      </div>

      <div className="w-full px-3 sm:px-6 lg:px-8 xl:px-10 relative flex items-center justify-between">
        {/* Left Side - Home Pill with #f5f3f0 bg & divider */}
        <Link
          href="/"
          className={`bg-[#f5f3f0] flex items-center gap-2 sm:gap-2.5 rounded-[10px] px-2.5 sm:px-3 h-10 text-sm shadow-xs border border-black/[0.03] hover:opacity-90 transition-opacity z-20 ${
            pathname === '/' ? 'text-black' : 'text-neutral-700'
          }`}
          aria-label="Home"
        >
          <CabinetIcon size={26} className="size-[26px] text-black shrink-0 translate-y-[-0.5px]" color="currentColor" doorColor="#939393" />
          <div className="h-4 w-px bg-black/[0.08]" />
          <span className="text-sm font-medium tracking-tight">
            Home
          </span>
        </Link>

        {/* Center - Gooey-feel Utility Cluster (Wishlist + CueDesign Search + Cart) */}
        <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 z-20 pointer-events-auto flex items-center gap-1 sm:gap-1.5">
          {/* Wishlist Button with PulseHeart */}
          <div className="h-10 px-2.5 sm:px-3 bg-[#f5f3f0] hover:bg-[#edebe8] transition-colors rounded-[10px] border border-black/[0.03] shadow-xs flex items-center justify-center cursor-pointer active:scale-95 group">
            <PulseHeart
              count={dynamicWishlistCount}
              liked={dynamicWishlistCount > 0}
              showCount={dynamicWishlistCount > 0}
              readOnlyCount
              size={20}
              corner={8}
              pillColor="transparent"
              idleColor="#17181a"
              likedColor="#e11d48"
              textColor="#17181a"
              onClick={() => router.push('/wishlist')}
              label="Wishlist"
              className="cursor-pointer"
            />
          </div>

          {/* CueDesign Search Bar Pill with curvy roundness (rounded-full) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="h-10 w-[95px] xs:w-[130px] sm:w-[180px] md:w-[220px] lg:w-[260px] xl:w-[280px] px-3.5 sm:px-4 bg-[#f5f3f0] hover:bg-[#edebe8] transition-colors rounded-full flex items-center gap-1.5 sm:gap-2 border border-black/[0.03] shadow-xs cursor-pointer group active:scale-[0.98]"
            aria-label="Search products"
          >
            <HugeiconsIcon
              icon={Search01Icon}
              size={16}
              className="text-neutral-400 group-hover:text-black transition-colors shrink-0"
            />
            <span className="flex-1 text-left text-sm font-normal text-neutral-400 group-hover:text-neutral-600 transition-colors truncate">
              Search...
            </span>
            <kbd className="hidden sm:inline-flex text-[11px] font-medium text-neutral-500 bg-black/[0.05] px-2 py-0.5 rounded-full shrink-0">
              Ctrl K
            </kbd>
          </button>

          {/* Cart Button */}
          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="h-10 px-2.5 sm:px-3 bg-[#f5f3f0] hover:bg-[#edebe8] transition-colors rounded-[10px] border border-black/[0.03] shadow-xs flex items-center justify-center gap-1.5 active:scale-95 text-[#17181a] group cursor-pointer"
          >
            <HugeiconsIcon
              icon={ShoppingCart01Icon}
              size={20}
              className="text-[#17181a] group-hover:scale-105 transition-transform shrink-0"
            />
            {dynamicCartCount > 0 && (
              <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-black text-[9px] font-medium text-white leading-none tabular-nums">
                {dynamicCartCount > 9 ? '9+' : dynamicCartCount}
              </span>
            )}
          </Link>
        </div>

        {/* Right Side - Unified Navigation & Action Pill (Adaptive roundness: 10px on left, curvy 20px semi-circle on right when logged in; uniform 10px when signed out) */}
        <div
          className={`bg-[#f5f3f0] flex items-center gap-1 p-1 h-10 shadow-xs border border-black/[0.03] z-20 transition-all rounded-[10px] ${
            user ? 'rounded-r-[20px]' : ''
          }`}
        >
          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navigationLinks.map((link) => {
              const isActive = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`h-8 flex items-center px-3 text-sm font-medium transition-all rounded-[6px] ${
                    isActive
                      ? 'bg-white text-black shadow-xs'
                      : 'text-neutral-600 hover:text-black hover:bg-white/50'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>

          {/* Desktop Divider between navigation links and actions */}
          <div className="hidden lg:block h-4 w-px bg-black/[0.08] mx-0.5" />

          {/* Auth: Sign In & Sign Up buttons when signed out, Profile Dropdown when signed in */}
          {loading ? (
            <div className="size-8 rounded-full bg-neutral-200 animate-pulse ml-0.5" />
          ) : !user ? (
            <>
              {/* Desktop Sign In and Sign Up buttons */}
              <div className="hidden sm:flex items-center gap-1 pl-0.5">
                <button
                  type="button"
                  onClick={() => setSignInOpen(true)}
                  className="h-8 px-3 flex items-center text-sm font-medium text-neutral-700 text-black bg-white/60 rounded-[6px] transition-colors cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setSignUpOpen(true)}
                  className="h-8 px-3.5 flex items-center text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-[6px] shadow-xs transition-colors cursor-pointer"
                >
                  Sign Up
                </button>
              </div>

              {/* Mobile icon fallback */}
              <Button
                onClick={() => setSignInOpen(true)}
                variant="ghost"
                size="icon"
                className="sm:hidden size-8 rounded-full bg-black hover:bg-neutral-800 text-white shadow-xs p-0 overflow-hidden cursor-pointer transition-transform active:scale-95"
                aria-label="Sign in"
              >
                <HugeiconsIcon icon={UserAccountIcon} size={16} />
              </Button>
            </>
          ) : (
            <DropdownMenu onOpenChange={setDropdownOpen}>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full bg-white shadow-xs p-0 overflow-hidden hover:opacity-90 cursor-pointer ml-0.5"
                  aria-label="User account"
                >
                  {getUserAvatar() ? (
                    <Image
                      src={getUserAvatar()!}
                      alt="Profile"
                      width={32}
                      height={32}
                      className="size-full object-cover rounded-full"
                      unoptimized
                    />
                  ) : (
                    <div className="size-full rounded-full bg-black text-white flex items-center justify-center text-sm font-medium">
                      {getUserInitial()}
                    </div>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 font-switzer rounded-[14px] p-1.5 shadow-xl border border-black/[0.06] bg-white">
                <div className="px-3 py-2 text-xs font-normal text-muted-foreground truncate border-b border-gray-100">
                  Signed in as<br />
                  <span className="text-sm font-medium text-foreground truncate block">{user.email}</span>
                </div>
                <DropdownMenuItem asChild className="rounded-[8px] cursor-pointer text-xs font-normal py-2 px-3 mt-1 hover:bg-neutral-100">
                  <Link href="/orders" className="cursor-pointer">
                    My Orders
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1" />
                <DropdownMenuItem onClick={() => setSignOutOpen(true)} className="rounded-[8px] cursor-pointer text-red-600 text-xs font-normal py-2 px-3 hover:bg-red-50">
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Mobile Menu Toggle (< lg) */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden size-8 rounded-md bg-white hover:bg-neutral-100 text-black shadow-xs p-0 transition-transform active:scale-95 cursor-pointer"
            aria-label="Toggle menu"
          >
            <HugeiconsIcon icon={mobileMenuOpen ? Cancel01Icon : Menu01Icon} size={16} />
          </Button>
        </div>
      </div>

      {/* Mobile Menu Panel (< lg) */}
      {mobileMenuOpen && (
        <div className="lg:hidden w-full px-4 sm:px-6 pt-2">
          <div className="bg-[#f5f3f0] rounded-[14px] p-2 shadow-lg border border-black/[0.04] flex flex-col gap-1">
            {navigationLinks.map((link) => {
              const isActive = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    isActive
                      ? 'bg-white text-black shadow-xs'
                      : 'text-neutral-700 hover:bg-white/60 hover:text-black'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}

            {!user && (
              <div className="pt-2 border-t border-black/[0.06] flex flex-col gap-1.5 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setSignInOpen(true)
                  }}
                  className="h-9 w-full bg-white text-black text-sm font-medium rounded-lg shadow-xs flex items-center justify-center cursor-pointer hover:bg-neutral-50 transition-colors"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    setSignUpOpen(true)
                  }}
                  className="h-9 w-full bg-black text-white text-sm font-medium rounded-lg shadow-xs flex items-center justify-center cursor-pointer hover:bg-neutral-800 transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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

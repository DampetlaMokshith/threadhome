'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Cancel01Icon,
  Search01Icon,
} from '@hugeicons/core-free-icons'
import type { User as SupabaseUser } from '@supabase/supabase-js'

import { Button } from '@/components/ui/button'
import {
  VibrantDropdown,
  VibrantDropdownHeader,
  VibrantDropdownItem,
  VibrantDropdownSeparator,
} from '@/components/ui/vibrant-dropdown'
import { SignInModal } from '@/components/auth/sign-in-modal'
import { SignUpModal } from '@/components/auth/sign-up-modal'
import { SignOutDialog } from '@/components/auth/sign-out-dialog'
import { SearchDialog } from '@/components/search-dialog'
import { VibrantBrandLogo } from '@/components/layout/vibrant-brand-logo'
import { TopStickyBar } from '@/components/layout/top-sticky-bar'
import { Menu09DuotoneIcon } from '@/components/icons/menu-09-icon'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { TextMorph } from '@/components/ui/text-morph'
import PulseHeart from '@/components/PulseHeart'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { getWishlistCount } from '@/lib/supabase/wishlist'
import { getCartCount } from '@/lib/supabase/cart'
import { motion } from 'framer-motion'
import { AppTooltip } from '@/components/ui/tooltip'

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
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [dynamicWishlistCount, setDynamicWishlistCount] = useState(0)
  const [dynamicCartCount, setDynamicCartCount] = useState(0)
  const [wishlistImpact, setWishlistImpact] = useState(false)
  const [impactKey, setImpactKey] = useState(0)
  const [cartImpact, setCartImpact] = useState(false)
  const [cartImpactKey, setCartImpactKey] = useState(0)
  const [bannerVisible, setBannerVisible] = useState(true)
  const supabase = createClient()

  // Sync banner dismissal across pages in this session
  useEffect(() => {
    try {
      if (sessionStorage.getItem('threadhome_banner_dismissed') === 'true') {
        setBannerVisible(false)
      }
    } catch {}
  }, [])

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
    const handleWishlistParticleLanded = () => {
      setWishlistImpact(true)
      setImpactKey((k) => k + 1)
      loadCounts()
      setTimeout(() => setWishlistImpact(false), 450)
    }
    const handleCartParticleLanded = () => {
      setCartImpact(true)
      setCartImpactKey((k) => k + 1)
      loadCounts()
      setTimeout(() => setCartImpact(false), 450)
    }

    window.addEventListener('wishlistUpdated', handleWishlistUpdate)
    window.addEventListener('cartUpdated', handleCartUpdate)
    window.addEventListener('openSignIn', handleOpenSignIn)
    window.addEventListener('wishlistParticleLanded', handleWishlistParticleLanded)
    window.addEventListener('cartParticleLanded', handleCartParticleLanded)

    return () => {
      window.removeEventListener('wishlistUpdated', handleWishlistUpdate)
      window.removeEventListener('cartUpdated', handleCartUpdate)
      window.removeEventListener('openSignIn', handleOpenSignIn)
      window.removeEventListener('wishlistParticleLanded', handleWishlistParticleLanded)
      window.removeEventListener('cartParticleLanded', handleCartParticleLanded)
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
    <div className="sticky top-0 z-50 w-full select-none font-switzer">
      {/* Top Sticky Fixed Bar above Nav Bar (useplanes.com Replica) */}
      <TopStickyBar
        isOpen={bannerVisible}
        onDismiss={() => setBannerVisible(false)}
      />

      <header className="relative py-2.5">
        {/* Progressive Blur Layer covering the gap and navbar (Kobbe.io Replica) */}
        <div className="progressive-blur-top" aria-hidden="true">
        <div></div>
        <div></div>
        <div></div>
        <div></div>
        <div></div>
        <div></div>
      </div>

      <div className="w-full px-2 sm:px-4 md:px-6 lg:px-8 xl:px-10 relative flex items-center justify-between gap-1 sm:gap-2">
        {/* Left Side - Home Brand Pill with Vibrant Design Logo Hover replica */}
        <VibrantBrandLogo pathname={pathname} />

        {/* Center - Gooey-feel Utility Cluster (Wishlist + CueDesign Search + Cart) */}
        <div className="flex items-center gap-1 sm:gap-1.5 z-20 pointer-events-auto md:absolute md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 shrink-0">
          {/* Wishlist Button with PulseHeart */}
          <AppTooltip content="Wishlist" side="bottom">
            <motion.div
              id="navbar-wishlist-button"
              data-navbar-wishlist-target="true"
              animate={wishlistImpact ? { scale: [1, 1.22, 0.95, 1] } : { scale: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-10 px-2 sm:px-2.5 md:px-3 bg-[#f5f3f0] hover:bg-[#edebe8] transition-colors rounded-full border border-black/[0.03] shadow-xs flex items-center justify-center cursor-pointer active:scale-95 group shrink-0"
            >
              {/* Organic pulse ring ripple upon particle impact */}
              {wishlistImpact && (
                <motion.span
                  key={impactKey}
                  className="absolute inset-0 rounded-full border-2 border-rose-500/50 pointer-events-none"
                  initial={{ scale: 0.9, opacity: 0.8 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              )}
              <PulseHeart
                count={dynamicWishlistCount}
                liked={dynamicWishlistCount > 0}
                showCount={dynamicWishlistCount > 0}
                readOnlyCount
                size={19}
                corner={8}
                pillColor="transparent"
                idleColor="#17181a"
                likedColor="#e11d48"
                textColor="#17181a"
                onClick={() => {
                  if (!user) {
                    toast.error('Please sign in', {
                      description: 'You need to be logged in to view your wishlist',
                      action: {
                        label: 'Sign In',
                        onClick: () => window.dispatchEvent(new Event('openSignIn')),
                      },
                    })
                  } else {
                    router.push('/wishlist')
                  }
                }}
                label="Wishlist"
                className="cursor-pointer"
              />
            </motion.div>
          </AppTooltip>

          {/* CueDesign Search Bar: Round full icon button on small screens (< md), expandable search pill on md+ */}
          <AppTooltip content="Search products" shortcut="Ctrl K" side="bottom">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="h-10 w-10 md:w-[190px] lg:w-[240px] xl:w-[280px] md:px-3.5 bg-[#f5f3f0] hover:bg-[#edebe8] transition-all rounded-full flex items-center justify-center md:justify-start gap-2 border border-black/[0.03] shadow-xs cursor-pointer group active:scale-[0.98] shrink-0"
              aria-label="Search products"
            >
              <HugeiconsIcon
                icon={Search01Icon}
                size={18}
                className="text-neutral-500 group-hover:text-black transition-colors shrink-0"
              />
              <span className="hidden md:inline-block flex-1 text-left text-sm font-normal text-neutral-400 group-hover:text-neutral-600 transition-colors truncate">
                Search...
              </span>
              <kbd className="hidden lg:inline-flex text-[11px] font-medium text-neutral-500 bg-black/[0.05] px-2 py-0.5 rounded-full shrink-0">
                Ctrl K
              </kbd>
            </button>
          </AppTooltip>

          {/* Cart Button */}
          <AppTooltip content="Shopping cart" side="bottom">
            <motion.div
              id="navbar-cart-button"
              data-navbar-cart-target="true"
              animate={cartImpact ? { scale: [1, 1.22, 0.95, 1] } : { scale: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-10 px-2 sm:px-2.5 md:px-3 bg-[#f5f3f0] hover:bg-[#edebe8] transition-colors rounded-full border border-black/[0.03] shadow-xs flex items-center justify-center gap-1 active:scale-95 text-[#17181a] group cursor-pointer shrink-0"
            >
              {/* Organic pulse ring ripple upon cart particle impact */}
              {cartImpact && (
                <motion.span
                  key={cartImpactKey}
                  className="absolute inset-0 rounded-full border-2 border-black/35 pointer-events-none"
                  initial={{ scale: 0.9, opacity: 0.8 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                />
              )}
              <Link
                href="/cart"
                aria-label="Shopping cart"
                onClick={(e) => {
                  if (!user) {
                    e.preventDefault()
                    toast.error('Please sign in', {
                      description: 'You need to be logged in to view your cart',
                      action: {
                        label: 'Sign In',
                        onClick: () => window.dispatchEvent(new Event('openSignIn')),
                      },
                    })
                  }
                }}
                className="flex items-center justify-center gap-1 size-full"
              >
                <Trolley01DuotoneIcon
                  size={20}
                  strokeWidth={2}
                  className="group-hover:scale-105 transition-transform shrink-0"
                />
                {dynamicCartCount > 0 && (
                  <span
                    aria-live="polite"
                    className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-black text-[9px] font-medium text-white leading-none tabular-nums"
                  >
                    <TextMorph>{dynamicCartCount > 9 ? '9+' : dynamicCartCount}</TextMorph>
                  </span>
                )}
              </Link>
            </motion.div>
          </AppTooltip>
        </div>

        {/* Right Side - Unified Navigation & Action Pill (Adaptive roundness: 10px on left, curvy 20px semi-circle on right when logged in on desktop; uniform 10px otherwise) */}
        <div
          className={`bg-[#f5f3f0] flex items-center gap-1 p-1 h-10 shadow-xs border border-black/[0.03] z-20 transition-all rounded-[10px] shrink-0 ${
            user ? 'lg:rounded-r-[20px]' : ''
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

          {/* Auth: Sign In & Sign Up buttons directly on the navbar when signed out, Profile Dropdown when signed in */}
          {loading ? (
            <div className="size-8 rounded-full bg-neutral-200 animate-pulse ml-0.5" />
          ) : !user ? (
            <div className="flex items-center gap-1 pl-0.5">
              <button
                type="button"
                onClick={() => setSignInOpen(true)}
                className="h-8 px-2.5 sm:px-3.5 flex items-center text-xs sm:text-sm font-medium text-neutral-700 text-black bg-white/70  hover:bg-white/50 rounded-[6px] transition-colors cursor-pointer shrink-0"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setSignUpOpen(true)}
                className="h-8 px-2.5 sm:px-3.5 flex items-center text-xs sm:text-sm font-medium text-white bg-black hover:bg-neutral-800 rounded-[6px] shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                Sign Up
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Menu Toggle button beside the profile circle on mobile (< lg) */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden size-8 rounded-[8px] bg-white hover:bg-neutral-100 text-black shadow-xs p-0 transition-transform active:scale-95 cursor-pointer shrink-0"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? (
                  <HugeiconsIcon icon={Cancel01Icon} size={16} />
                ) : (
                  <Menu09DuotoneIcon size={16} strokeWidth={2} />
                )}
              </Button>

              <VibrantDropdown
                isOpen={dropdownOpen}
                onOpenChange={setDropdownOpen}
                width={224}
                align="end"
                buttonWidth={32}
                buttonHeight={32}
                buttonRadius={16}
                panelRadius={14}
                gap={8}
                layerZIndex={60}
                className="lg:ml-1.5"
                trigger={
                  <div
                    className="relative size-8 rounded-full cursor-pointer hover:opacity-90 transition-all active:scale-95 flex items-center justify-center shrink-0"
                    aria-label="User account and menu"
                  >
                    {/* Standalone circular profile avatar (no white background wrapper) */}
                    <div className="size-8 rounded-full overflow-hidden shadow-xs border border-black/[0.06] bg-white flex items-center justify-center">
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
                          <TextMorph>{getUserInitial()}</TextMorph>
                        </div>
                      )}
                    </div>

                    {/* Desktop Only: Menu09DuotoneIcon layered at bottom-left of circle */}
                    <span className="hidden lg:block absolute -left-2 -bottom-1 z-10 pointer-events-none">
                      <Menu09DuotoneIcon size={20} strokeWidth={2} />
                    </span>
                  </div>
                }
              >
                <VibrantDropdownHeader
                  label="Signed in as"
                  value={<TextMorph>{user.email}</TextMorph>}
                />
                <VibrantDropdownItem
                  href="/orders"
                  active={pathname === '/orders'}
                  onClick={() => setDropdownOpen(false)}
                >
                  My Orders
                </VibrantDropdownItem>
                <VibrantDropdownSeparator />
                <VibrantDropdownItem
                  variant="destructive"
                  onClick={() => {
                    setDropdownOpen(false)
                    setSignOutOpen(true)
                  }}
                >
                  Sign Out
                </VibrantDropdownItem>
              </VibrantDropdown>
            </>
          )}

          {/* Mobile Menu Toggle (< lg) for signed-out users */}
          {!user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden size-8 rounded-md bg-white hover:bg-neutral-100 text-black shadow-xs p-0 transition-transform active:scale-95 cursor-pointer shrink-0"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <HugeiconsIcon icon={Cancel01Icon} size={16} />
              ) : (
                <Menu09DuotoneIcon size={16} strokeWidth={2} />
              )}
            </Button>
          )}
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
    </div>
  )
}

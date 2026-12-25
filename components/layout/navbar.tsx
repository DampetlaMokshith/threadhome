'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Cancel01Icon,
  ChevronDownIcon,
  Search01Icon,
} from '@hugeicons/core-free-icons'

import {
  VibrantDropdown,
  VibrantDropdownHeader,
  VibrantDropdownItem,
  VibrantDropdownSeparator,
} from '@/components/ui/vibrant-dropdown'
import { VibrantBrandLogo } from '@/components/layout/vibrant-brand-logo'
import { sound } from '@/lib/sound'
import { useSharedHoverIndicator } from '@/lib/use-shared-hover-indicator'

const SignOutDialog = dynamic(
  () => import('@/components/auth/sign-out-dialog').then((m) => m.SignOutDialog),
  { ssr: false }
)
const SearchDialog = dynamic(
  () => import('@/components/search-dialog').then((m) => m.SearchDialog),
  { ssr: false }
)
import { Menu09DuotoneIcon } from '@/components/icons/menu-09-icon'
import { Trolley01DuotoneIcon } from '@/components/icons/trolley-01-icon'
import { TextMorph } from '@/components/ui/text-morph'
import PulseHeart from '@/components/PulseHeart'
import { useWishlist } from '@/components/wishlist/wishlist-context'
import { useCart } from '@/components/cart/cart-context'
import { getLoginUrl } from '@/lib/auth-redirect'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
import { AppTooltip } from '@/components/ui/tooltip'

// Navigation links matching user requirement (Home moved to left logo pill)
const navigationLinks = [
  { href: '/products', label: 'Products' },
  { href: '/brands', label: 'Brands' },
  { href: '/categories', label: 'Categories' },
  { href: '/about', label: 'About Us' },
]

function NavCountBadge({ loading, count }: { loading: boolean; count: number }) {
  if (loading) {
    return (
      <span
        aria-hidden="true"
        className="size-4 rounded-full bg-black/15 animate-pulse shrink-0"
      />
    )
  }
  if (count <= 0) return null
  return (
    <span
      aria-live="polite"
      className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-black text-[9px] font-medium text-white leading-none tabular-nums"
    >
      <TextMorph>{count > 9 ? '9+' : count}</TextMorph>
    </span>
  )
}

export default function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [isMobileNav, setIsMobileNav] = useState<boolean | null>(null)
  const [wishlistImpact, setWishlistImpact] = useState(false)
  const [impactKey, setImpactKey] = useState(0)
  const [cartImpact, setCartImpact] = useState(false)
  const [cartImpactKey, setCartImpactKey] = useState(0)
  const [avatarLoadError, setAvatarLoadError] = useState(false)
  const desktopNavRef = useRef<HTMLElement | null>(null)
  const navHoverIndicatorRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)')
    const sync = () => setIsMobileNav(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useSharedHoverIndicator({
    containerRef: desktopNavRef,
    indicatorRef: navHoverIndicatorRef,
    itemSelector: '[data-navbar-nav-item]',
    minMediaQuery: '(min-width: 1024px)',
    deps: [pathname, isMobileNav],
  })

  const {
    user,
    authLoaded,
    wishlistCount,
    isLoaded: wishlistLoaded,
    clearSessionState,
  } = useWishlist()
  const { cartCount, cartLoaded } = useCart()

  const loading = !authLoaded
  const showWishlistSkeleton = !authLoaded || (Boolean(user) && !wishlistLoaded)
  const showCartSkeleton = !authLoaded || (Boolean(user) && !cartLoaded)

  // Ensure document-level sticky coordinates stay clean and synced
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.removeProperty('--banner-height')
      document.documentElement.style.removeProperty('--banner-h')
      document.documentElement.style.setProperty('--nav-total-height', '56px')
    }
  }, [])

  // Keyboard shortcut for search (Ctrl+K or Cmd+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        sound.searchOpen()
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

  // Visual pulse feedback when particles land on navbar icons (counts sync in root providers)
  useEffect(() => {
    let wishlistTimer: ReturnType<typeof setTimeout> | undefined
    let cartTimer: ReturnType<typeof setTimeout> | undefined

    const handleWishlistParticleLanded = () => {
      setWishlistImpact(true)
      setImpactKey((k) => k + 1)
      if (wishlistTimer) clearTimeout(wishlistTimer)
      wishlistTimer = setTimeout(() => setWishlistImpact(false), 450)
    }

    const handleCartParticleLanded = () => {
      setCartImpact(true)
      setCartImpactKey((k) => k + 1)
      if (cartTimer) clearTimeout(cartTimer)
      cartTimer = setTimeout(() => setCartImpact(false), 450)
    }

    window.addEventListener('wishlistParticleLanded', handleWishlistParticleLanded)
    window.addEventListener('cartParticleLanded', handleCartParticleLanded)

    return () => {
      if (wishlistTimer) clearTimeout(wishlistTimer)
      if (cartTimer) clearTimeout(cartTimer)
      window.removeEventListener('wishlistParticleLanded', handleWishlistParticleLanded)
      window.removeEventListener('cartParticleLanded', handleCartParticleLanded)
    }
  }, [])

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

  const userAvatarUrl = getUserAvatar()

  useEffect(() => {
    setAvatarLoadError(false)
  }, [userAvatarUrl])

  const handleSignOut = async () => {
    try {
      await fetch('/auth/signout', { method: 'POST' })
      clearSessionState()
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

  const handleWishlistClick = () => {
    if (!user) {
      toast.error('Please log in', {
        description: 'You need to be logged in to view your wishlist',
        action: {
          label: 'Login',
          onClick: () => router.push(getLoginUrl()),
        },
      })
    } else {
      router.push('/wishlist')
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

      <div className="w-full px-2 sm:px-4 md:px-6 lg:px-8 xl:px-10 relative z-10 flex items-center justify-between gap-1 sm:gap-2">
        {/* Left Side - Home Brand Pill with Vibrant Design Logo Hover replica */}
        <VibrantBrandLogo pathname={pathname} />

        {/* Center - Gooey-feel Utility Cluster (Wishlist + CueDesign Search + Cart) */}
        <div className="flex items-center gap-1 sm:gap-1.5 z-20 pointer-events-auto md:absolute md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 shrink-0">
          {/* Wishlist Button with PulseHeart + circular count badge */}
          <AppTooltip content="Wishlist" side="bottom">
            <motion.div
              id="navbar-wishlist-button"
              data-navbar-wishlist-target="true"
              onClick={handleWishlistClick}
              animate={wishlistImpact ? { scale: [1, 1.22, 0.95, 1] } : { scale: 1 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-10 px-2 sm:px-2.5 md:px-3 bg-[#f5f3f0] hover:bg-[#edebe8] transition-colors rounded-full border border-black/[0.03] shadow-xs flex items-center justify-center gap-1 cursor-pointer active:scale-95 group shrink-0"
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
                count={showWishlistSkeleton ? 0 : wishlistCount}
                liked={!showWishlistSkeleton && wishlistCount > 0}
                showCount={false}
                readOnlyCount
                size={19}
                corner={8}
                pillColor="transparent"
                idleColor="#17181a"
                likedColor="#e11d48"
                textColor="#17181a"
                label="Wishlist"
                className="cursor-pointer"
              />
              <NavCountBadge loading={showWishlistSkeleton} count={wishlistCount} />
            </motion.div>
          </AppTooltip>

          {/* CueDesign Search Bar: Round full icon button on small screens (< md), expandable search pill on md+ */}
          <AppTooltip content="Search products" shortcut="Ctrl K" side="bottom">
            <button
              type="button"
              onClick={() => {
                sound.searchOpen()
                setSearchOpen(true)
              }}
              className="h-10 w-10 md:w-[190px] lg:w-[240px] xl:w-[280px] md:px-3.5 bg-[#f5f3f0] hover:bg-[#edebe8] transition-all rounded-full flex items-center justify-center md:justify-start gap-2 border border-black/[0.03] shadow-xs cursor-pointer group active:scale-[0.98] shrink-0"
            >
              <HugeiconsIcon
                icon={Search01Icon}
                size={18}
                className="text-neutral-500 group-hover:text-black transition-colors shrink-0"
              />
              <span className="sr-only md:hidden">Search products</span>
              <span className="hidden md:inline-block flex-1 text-left text-sm font-normal text-neutral-400 group-hover:text-neutral-600 transition-colors truncate">
                Search...
              </span>
              <kbd
                aria-hidden="true"
                className="hidden lg:inline-flex text-[11px] font-medium text-neutral-500 bg-black/[0.05] px-2 py-0.5 rounded-full shrink-0"
              >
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
                    toast.error('Please log in', {
                      description: 'You need to be logged in to view your cart',
                      action: {
                        label: 'Login',
                        onClick: () => router.push(getLoginUrl()),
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
                <NavCountBadge loading={showCartSkeleton} count={cartCount} />
              </Link>
            </motion.div>
          </AppTooltip>
        </div>

        {/* Right Side - Unified Navigation & Action Pill (Adaptive roundness: 10px on left, curvy 20px semi-circle on right when logged in on desktop; uniform 10px otherwise) */}
        <div
          className={`bg-[#f5f3f0] flex items-center gap-1 p-1 h-10 shadow-xs border border-black/[0.03] z-20 transition-all rounded-[10px] shrink-0 ${user ? 'lg:rounded-r-[20px]' : ''
            }`}
        >
          {/* Desktop Navigation Links */}
          {isMobileNav !== true && (
            <>
              <nav ref={desktopNavRef} className="relative hidden lg:flex items-center gap-1">
                <span
                  ref={navHoverIndicatorRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 z-0 rounded-[6px] bg-white/75 opacity-0 will-change-[transform,width,height]"
                />
                {navigationLinks.map((link) => {
                  const isActive = pathname === link.href
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      data-navbar-nav-item
                      data-active={isActive ? 'true' : undefined}
                      className={`relative h-8 flex items-center px-3 text-sm font-medium transition-colors rounded-[6px] focus-visible:outline-none ${isActive
                        ? 'z-[2] bg-white text-black shadow-xs'
                        : 'z-[1] text-neutral-600 hover:text-black focus-visible:text-black [@media(hover:hover)_and_(pointer:fine)]:hover:bg-transparent hover:bg-white/50'
                        }`}
                    >
                      {link.label}
                    </Link>
                  )
                })}
              </nav>

              {/* Desktop Divider between navigation links and actions */}
              <div className="hidden lg:block h-4 w-px bg-black/[0.08] mx-0.5" />
            </>
          )}

          {/* Mobile Navigation Dropdown (< lg): 2-column menu (Products/Brands/Categories | About Us/My Orders/Settings) */}
          {isMobileNav !== false && (
            <VibrantDropdown
              isOpen={mobileMenuOpen}
              onOpenChange={setMobileMenuOpen}
              width={264}
              align="end"
              buttonWidth={32}
              buttonHeight={32}
              buttonRadius={6}
              panelRadius={14}
              gap={8}
              layerZIndex={60}
              className="lg:hidden shrink-0"
              trigger={
                <span
                  className="size-8 rounded-[6px] bg-white hover:bg-neutral-100 text-black shadow-xs flex items-center justify-center transition-transform active:scale-95 cursor-pointer shrink-0"
                  aria-label="Toggle menu"
                >
                  {mobileMenuOpen ? (
                    <HugeiconsIcon icon={Cancel01Icon} size={16} />
                  ) : (
                    <Menu09DuotoneIcon size={16} strokeWidth={2} />
                  )}
                </span>
              }
            >
              <div className="grid grid-cols-2 gap-1">
                <div className="flex flex-col">
                  <VibrantDropdownItem
                    href="/products"
                    active={pathname === '/products'}
                    fontWeight="normal"
                    className="justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Products
                  </VibrantDropdownItem>
                  <VibrantDropdownItem
                    href="/brands"
                    active={pathname === '/brands'}
                    fontWeight="normal"
                    className="justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Brands
                  </VibrantDropdownItem>
                  <VibrantDropdownItem
                    href="/categories"
                    active={pathname === '/categories'}
                    fontWeight="normal"
                    className="justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Categories
                  </VibrantDropdownItem>
                </div>
                <div className="flex flex-col">
                  <VibrantDropdownItem
                    href="/about"
                    active={pathname === '/about'}
                    fontWeight="normal"
                    className="justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    About Us
                  </VibrantDropdownItem>
                  <VibrantDropdownItem
                    href="/orders"
                    active={pathname === '/orders' || pathname?.startsWith('/orders/')}
                    fontWeight="normal"
                    className="justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    My Orders
                  </VibrantDropdownItem>
                  <VibrantDropdownItem
                    href="/settings"
                    active={pathname === '/settings' || pathname?.startsWith('/settings/')}
                    fontWeight="normal"
                    className="justify-start gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Settings
                  </VibrantDropdownItem>
                </div>
              </div>
            </VibrantDropdown>
          )}

          {/* Auth: Single Login button when signed out, Profile Dropdown when signed in */}
          {loading ? (
            <div className="size-8 rounded-full bg-neutral-200 animate-pulse ml-0.5" />
          ) : !user ? (
            <div className="flex items-center">
              <Link
                href={getLoginUrl(pathname)}
                className="h-8 px-3 sm:px-3.5 flex items-center text-xs sm:text-sm font-medium text-white bg-[#27272a] hover:bg-[#3f3f46] rounded-[6px] shadow-xs transition-colors shrink-0 whitespace-nowrap"
              >
                Login
              </Link>
            </div>
          ) : (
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
                hideClosedBackdrop
                className="lg:ml-1.5"
                trigger={
                  <span
                    className="relative size-8 rounded-full cursor-pointer hover:opacity-90 transition-all active:scale-95 flex items-center justify-center shrink-0"
                    aria-label="User account and menu"
                  >
                    {/* Standalone circular profile avatar (no white background wrapper) */}
                    <span className="size-8 rounded-full overflow-hidden flex items-center justify-center">
                      {userAvatarUrl && !avatarLoadError ? (
                        <Image
                          src={userAvatarUrl}
                          alt="Profile"
                          width={32}
                          height={32}
                          sizes="32px"
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarLoadError(true)}
                          className="size-full object-cover rounded-full"
                        />
                      ) : (
                        <span className="size-full rounded-full bg-black text-white flex items-center justify-center text-sm font-medium">
                          <TextMorph>{getUserInitial()}</TextMorph>
                        </span>
                      )}
                    </span>

                    {/* Desktop Only: Menu09DuotoneIcon layered at bottom-left of circle */}
                    <span className="hidden lg:block absolute -left-2 -bottom-1 z-10 pointer-events-none">
                      <Menu09DuotoneIcon size={20} strokeWidth={2} />
                    </span>

                    {/* Mobile Only: Down/Up toggle arrow at bottom-right of circle */}
                    <span className="lg:hidden absolute -right-0.5 -bottom-0.5 z-10 pointer-events-none size-3.5 rounded-full bg-white border border-black/[0.12] shadow-xs flex items-center justify-center text-neutral-800">
                      <HugeiconsIcon
                        icon={ChevronDownIcon}
                        size={10}
                        strokeWidth={2.5}
                        className={`transition-transform duration-200 ${dropdownOpen ? 'rotate-180' : ''}`}
                      />
                    </span>
                  </span>
                }
              >
                <VibrantDropdownHeader
                  label="Signed in as"
                  value={user.email}
                />
                {isMobileNav !== true && (
                  <div className="hidden lg:block">
                    <VibrantDropdownItem
                      href="/orders"
                      active={pathname === '/orders'}
                      fontWeight="normal"
                      onClick={() => setDropdownOpen(false)}
                    >
                      My Orders
                    </VibrantDropdownItem>
                    <VibrantDropdownItem
                      href="/settings"
                      active={pathname === '/settings' || pathname?.startsWith('/settings/')}
                      fontWeight="normal"
                      onClick={() => setDropdownOpen(false)}
                    >
                      Settings
                    </VibrantDropdownItem>
                    <VibrantDropdownSeparator />
                  </div>
                )}
                <VibrantDropdownItem
                  variant="destructive"
                  fontWeight="normal"
                  onClick={() => {
                    setDropdownOpen(false)
                    setSignOutOpen(true)
                  }}
                >
                  Sign Out
                </VibrantDropdownItem>
              </VibrantDropdown>
          )}
        </div>
      </div>

      {/* Sign Out Dialog (lazy-loaded on demand) */}
      {signOutOpen && (
        <SignOutDialog open={signOutOpen} onOpenChange={setSignOutOpen} onConfirm={handleSignOut} />
      )}

      {/* Search Dialog (lazy-loaded on demand) */}
      {searchOpen && (
        <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      )}
    </header>
  )
}

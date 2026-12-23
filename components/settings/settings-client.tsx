'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/navbar'
import Footer from '@/components/layout/footer'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { TextMorph } from '@/components/ui/text-morph'
import { useSharedHoverIndicator } from '@/lib/use-shared-hover-indicator'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  Award01Icon,
  CreditCardIcon,
  Mail01Icon,
  Notification02Icon,
  PackageIcon,
  SecurityCheckIcon,
  Sofa01Icon,
  TruckDeliveryIcon,
  UserIcon,
} from '@hugeicons/core-free-icons'
import { createClient } from '@/lib/supabase/client'
import { getLoginUrl } from '@/lib/auth-redirect'
import { getUserOrders } from '@/lib/supabase/orders'
import { getWishlistCount } from '@/lib/supabase/wishlist'
import { MemberAvatar } from '@/components/settings/settings-shared'
import { getLenisInstance } from '@/components/smooth-scroll-provider'
import { cn } from '@/lib/utils'
import {
  DEFAULT_DELIVERY_SETTINGS,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_PROFILE_SETTINGS,
  DEFAULT_SECURITY_SETTINGS,
  DEFAULT_SPACES_SETTINGS,
  DEFAULT_WARRANTY_SETTINGS,
  INITIAL_ADDRESSES,
  INITIAL_PAYMENT_METHODS,
  INITIAL_SESSIONS,
  INITIAL_SPACES,
  type ActiveSessionItem,
  type DeliverySettings,
  type NotificationSettings,
  type PaymentSettings,
  type ProfileSettings,
  type RoomSpace,
  type SavedAddress,
  type SavedPaymentMethod,
  type SecuritySettings,
  type SettingsSectionId,
  type SpacesSettings,
  type WarrantySettings,
} from '@/components/settings/settings-types'
import { ProfileSection } from '@/components/settings/sections/profile-section'
import { DeliverySection } from '@/components/settings/sections/delivery-section'
import { SpacesSection } from '@/components/settings/sections/spaces-section'
import { PaymentsSection } from '@/components/settings/sections/payments-section'
import { WarrantiesSection } from '@/components/settings/sections/warranties-section'
import { NotificationsSection } from '@/components/settings/sections/notifications-section'
import { SecuritySection } from '@/components/settings/sections/security-section'

interface NavSectionItem {
  id: SettingsSectionId
  label: string
  subtitle: string
  icon: IconSvgElement
}

const SETTINGS_NAV: NavSectionItem[] = [
  {
    id: 'profile',
    label: 'Profile & Identity',
    subtitle: 'Name, residence & units',
    icon: UserIcon,
  },
  {
    id: 'delivery',
    label: 'Delivery & Installation',
    subtitle: 'Addresses & lift access',
    icon: TruckDeliveryIcon,
  },
  {
    id: 'spaces',
    label: 'Spaces & Aesthetic',
    subtitle: 'Rooms, finishes & Hob AI',
    icon: Sofa01Icon,
  },
  {
    id: 'payments',
    label: 'Payments & GST',
    subtitle: 'Cards, UPI, EMI & tax ID',
    icon: CreditCardIcon,
  },
  {
    id: 'warranties',
    label: 'Warranty & Care',
    subtitle: '2-year cover & manuals',
    icon: Award01Icon,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    subtitle: 'Dispatch, SMS & drops',
    icon: Notification02Icon,
  },
  {
    id: 'security',
    label: 'Privacy & Security',
    subtitle: '2FA, sessions & export',
    icon: SecurityCheckIcon,
  },
]

function parseUserNames(
  metadata: Record<string, unknown> | undefined,
  email: string
): { firstName: string; lastName: string } {
  const firstMeta = typeof metadata?.first_name === 'string' ? metadata.first_name.trim() : ''
  const lastMeta = typeof metadata?.last_name === 'string' ? metadata.last_name.trim() : ''
  if (firstMeta || lastMeta) {
    return { firstName: firstMeta, lastName: lastMeta }
  }

  const fullNameRaw =
    (typeof metadata?.full_name === 'string' && metadata.full_name) ||
    (typeof metadata?.name === 'string' && metadata.name) ||
    ''

  const parts = fullNameRaw.trim().split(/\s+/).filter(Boolean)
  if (parts.length > 0) {
    return {
      firstName: parts[0],
      lastName: parts.slice(1).join(' '),
    }
  }

  const fallback = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'ThreadHome'
  return {
    firstName: fallback.charAt(0).toUpperCase() + fallback.slice(1),
    lastName: '',
  }
}

export function SettingsClient() {
  const [activeSection, setActiveSection] = useState<SettingsSectionId>('profile')
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const mobileTabsRef = useRef<HTMLDivElement | null>(null)
  const desktopNavRef = useRef<HTMLElement | null>(null)
  const hoverIndicatorRef = useRef<HTMLSpanElement | null>(null)
  const [mobileTabEdges, setMobileTabEdges] = useState({ canScrollLeft: false, canScrollRight: false })

  const updateMobileTabEdges = () => {
    const el = mobileTabsRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setMobileTabEdges({
      canScrollLeft: scrollLeft > 2,
      canScrollRight: scrollLeft + clientWidth < scrollWidth - 2,
    })
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tabParam = params.get('tab') as SettingsSectionId | null
    if (tabParam && SETTINGS_NAV.some((item) => item.id === tabParam)) {
      setActiveSection(tabParam)
    }
  }, [])

  useEffect(() => {
    updateMobileTabEdges()
    window.addEventListener('resize', updateMobileTabEdges)
    return () => window.removeEventListener('resize', updateMobileTabEdges)
  }, [isAuthenticated])

  useSharedHoverIndicator({
    containerRef: desktopNavRef,
    indicatorRef: hoverIndicatorRef,
    itemSelector: '[data-settings-nav-item]',
    enabled: Boolean(isAuthenticated),
    minMediaQuery: '(min-width: 1024px)',
    deps: [isAuthenticated, activeSection],
  })

  const handleSelectSection = (id: SettingsSectionId) => {
    setActiveSection(id)
    const url = new URL(window.location.href)
    if (id === 'profile') {
      url.searchParams.delete('tab')
    } else {
      url.searchParams.set('tab', id)
    }
    window.history.replaceState(null, '', url.toString())
    const lenis = getLenisInstance()
    if (lenis) {
      lenis.scrollTo(0, { immediate: true })
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }
  const [userEmail, setUserEmail] = useState('member@threadhome.in')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [memberSince, setMemberSince] = useState('2025')
  const [authProvider, setAuthProvider] = useState('Email & Password')
  const [ordersCount, setOrdersCount] = useState(0)
  const [wishlistCount, setWishlistCount] = useState(0)

  const [profile, setProfile] = useState<ProfileSettings>(DEFAULT_PROFILE_SETTINGS)
  const [addresses, setAddresses] = useState<SavedAddress[]>(INITIAL_ADDRESSES)
  const [delivery, setDelivery] = useState<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS)
  const [rooms, setRooms] = useState<RoomSpace[]>(INITIAL_SPACES)
  const [spaces, setSpaces] = useState<SpacesSettings>(DEFAULT_SPACES_SETTINGS)
  const [methods, setMethods] = useState<SavedPaymentMethod[]>(INITIAL_PAYMENT_METHODS)
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  )
  const [warranty, setWarranty] = useState<WarrantySettings>(DEFAULT_WARRANTY_SETTINGS)
  const [notifications, setNotifications] = useState<NotificationSettings>(
    DEFAULT_NOTIFICATION_SETTINGS
  )
  const [sessions, setSessions] = useState<ActiveSessionItem[]>(INITIAL_SESSIONS)
  const [security, setSecurity] = useState<SecuritySettings>(DEFAULT_SECURITY_SETTINGS)

  useEffect(() => {
    let active = true

    const loadUserContext = async () => {
      try {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!active) return

        if (!user) {
          setIsAuthenticated(false)
          return
        }

        setIsAuthenticated(true)
        const email = user.email || 'member@threadhome.in'
        setUserEmail(email)

        const metadata = user.user_metadata as Record<string, unknown> | undefined
        const avatar =
          (typeof metadata?.avatar_url === 'string' && metadata.avatar_url) ||
          (typeof metadata?.picture === 'string' && metadata.picture) ||
          null
        setAvatarUrl(avatar)

        const { firstName, lastName } = parseUserNames(metadata, email)
        const fullName = [firstName, lastName].filter(Boolean).join(' ')

        setProfile((prev) => ({
          ...prev,
          firstName: prev.firstName || firstName,
          lastName: prev.lastName || lastName,
        }))

        if (fullName) {
          setAddresses((prev) =>
            prev.map((addr) =>
              addr.recipientName === 'ThreadHome Member'
                ? { ...addr, recipientName: fullName }
                : addr
            )
          )
          setMethods((prev) =>
            prev.map((method) =>
              method.holderName === 'ThreadHome Member'
                ? { ...method, holderName: fullName }
                : method
            )
          )
        }

        if (user.created_at) {
          const year = new Date(user.created_at).getFullYear()
          if (!Number.isNaN(year)) setMemberSince(String(year))
        }

        const providerRaw = user.app_metadata?.provider
        if (providerRaw === 'google') {
          setAuthProvider('Google OAuth')
        }

        const [orders, wCount] = await Promise.all([
          getUserOrders().catch(() => []),
          getWishlistCount().catch(() => 0),
        ])
        if (!active) return
        setOrdersCount(orders.length)
        setWishlistCount(wCount)
      } catch {
        if (active) setIsAuthenticated(false)
      }
    }

    loadUserContext()

    const supabase = createClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUserContext()
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const displayName =
    [profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'ThreadHome Member'
  const initials = (profile.firstName || userEmail || 'T').charAt(0).toUpperCase()
  const activeNav =
    SETTINGS_NAV.find((item) => item.id === activeSection) || SETTINGS_NAV[0]

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-white font-switzer">
        <Navbar />
        <div className="pt-8 sm:pt-10 pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded-[10px] w-1/4 mb-8"></div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-24 bg-gray-100 rounded-[10px]"></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white font-switzer">
      <Navbar />

      <main className="pt-8 sm:pt-10 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page Header matching /orders alignment */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="type-h2 text-[22px] leading-[1.2] tracking-[-0.02em] sm:text-[36px] sm:leading-[1.25] sm:tracking-[-0.9px] text-foreground font-medium mb-1">
                  Settings
                </h1>
                <p className="type-small-body-14 text-muted-foreground flex items-center gap-1.5 flex-wrap">
                  <span>Account &amp; home workspace</span>
                  <span aria-hidden="true" className="text-neutral-300">/</span>
                  <TextMorph className="font-medium text-foreground">
                    {activeNav.label}
                  </TextMorph>
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:flex sm:items-center sm:flex-wrap">
                <Link href="/orders" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto rounded-md h-9 text-xs font-medium active:scale-[0.97] cursor-pointer"
                  >
                    <HugeiconsIcon icon={PackageIcon} className="size-3.5" />
                    My Orders
                  </Button>
                </Link>
                <Link href="/products" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    className="w-full sm:w-auto rounded-md h-9 text-xs font-medium group active:scale-[0.97] cursor-pointer"
                  >
                    <HugeiconsIcon
                      icon={ArrowLeft01Icon}
                      className="size-3.5 transition-transform group-hover:-translate-x-0.5"
                    />
                    Continue Shopping
                  </Button>
                </Link>
              </div>
            </div>

          </div>

          {!isAuthenticated ? (
            /* Not Authenticated State matching /orders, /wishlist, and /cart */
            <div>
              <EmptyState
                icon={UserIcon}
                titlePrimary="Sign in"
                titleMuted="to view your settings"
                description="Sign in to your account to manage your profile, delivery addresses, payments, and preferences."
                action={{ label: 'Login', href: getLoginUrl('/settings') }}
              />
            </div>
          ) : (
            <>
          {/* Mobile / Tablet Horizontal Category Tabs (< lg) */}
          <div className="lg:hidden mb-6 -mx-4 relative">
            <div
              ref={mobileTabsRef}
              onScroll={updateMobileTabEdges}
              className="px-4 overflow-x-auto scrollbar-hide scroll-smooth touch-pan-x snap-x snap-proximity"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              <div
                role="tablist"
                aria-label="Settings categories"
                className="inline-flex items-center gap-1.5 bg-[#f5f3f0] p-1.5 rounded-2xl border border-black/[0.04] min-w-full"
              >
                {SETTINGS_NAV.map((item) => {
                  const active = activeSection === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={(e) => {
                        handleSelectSection(item.id)
                        e.currentTarget.scrollIntoView({
                          behavior: 'smooth',
                          inline: 'center',
                          block: 'nearest',
                        })
                      }}
                      className={cn(
                        'inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer active:scale-[0.97] snap-start',
                        active
                          ? 'bg-white text-black shadow-xs'
                          : 'text-neutral-600 hover:text-black hover:bg-white/60'
                      )}
                    >
                      <HugeiconsIcon icon={item.icon} className="size-3.5 shrink-0" />
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Progressive Blur at Left & Right Ends */}
            <div
              aria-hidden="true"
              className={`progressive-blur-scroll-left transition-opacity duration-200 ${
                mobileTabEdges.canScrollLeft ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div />
              <div />
              <div />
              <div />
            </div>
            <div
              aria-hidden="true"
              className={`progressive-blur-scroll-right transition-opacity duration-200 ${
                mobileTabEdges.canScrollRight ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div />
              <div />
              <div />
              <div />
            </div>
          </div>

          {/* Desktop Split Layout: Sticky Sidebar + Section Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-[256px_minmax(0,1fr)] gap-7 xl:gap-10 items-start">
            {/* Sticky Left Sidebar */}
            <aside className="hidden lg:flex flex-col gap-3 sticky top-18">
              {/* Compact Member Card */}
              <div className="bg-white  p-3.5  flex items-center gap-3">
                <MemberAvatar
                  avatarUrl={avatarUrl}
                  alt={displayName}
                  initials={initials}
                  size="md"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    <TextMorph>{displayName}</TextMorph>
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {userEmail}
                  </p>
                </div>
              </div>

              {/* Navigation Pill Shell matching Navbar aesthetic with ReactDrops shared hover indicator */}
              <nav
                ref={desktopNavRef}
                aria-label="Settings sections"
                className="relative bg-[#f5f3f0]/85 border border-black/[0.04] rounded-2xl p-1.5 flex flex-col gap-0.5 shadow-xs"
              >
                <span
                  ref={hoverIndicatorRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 z-0 rounded-xl bg-white/75 opacity-0 will-change-[transform,width,height]"
                />
                {SETTINGS_NAV.map((item) => {
                  const active = activeSection === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-settings-nav-item
                      data-active={active ? 'true' : undefined}
                      onClick={() => handleSelectSection(item.id)}
                      className={cn(
                        'group relative w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors duration-150 cursor-pointer active:scale-[0.98]',
                        active
                          ? 'z-[2] bg-white text-black shadow-xs border border-black/[0.04]'
                          : 'z-[1] border border-transparent text-neutral-600 hover:text-black focus-visible:text-black focus-visible:outline-none'
                      )}
                    >
                      <HugeiconsIcon
                        icon={item.icon}
                        className={cn(
                          'size-5 shrink-0 transition-colors duration-150',
                          active
                            ? 'text-black'
                            : 'text-neutral-500 group-hover:text-black group-focus-visible:text-black'
                        )}
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium leading-tight truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                          {item.id === 'spaces' ? (
                            <>
                              Rooms, finishes &amp;{' '}
                              <span className="shimmer-text-dark font-medium">Hob AI</span>
                            </>
                          ) : (
                            item.subtitle
                          )}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </nav>

              {/* Showroom Concierge Help Box */}
              <div className="bg-neutral-50/80 border border-gray-200/80 rounded-2xl p-3.5 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 text-foreground">
                  <HugeiconsIcon icon={Mail01Icon} className="size-5" />
                  <span className="text-xs font-medium">Bengaluru Support Studio</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Need room measurement guidance or bulk installation scheduling?
                </p>
                <Link
                  href="/about#contact"
                  className="text-xs font-medium text-neutral-950 underline underline-offset-2 hover:opacity-75 transition-opacity w-fit"
                >
                  Contact our specialists
                </Link>
              </div>
            </aside>

            {/* Right Active Section Content */}
            <div
              key={activeSection}
              className="min-w-0"
              style={{ overflowAnchor: 'none' }}
            >
              {activeSection === 'profile' && (
                <ProfileSection
                  profile={profile}
                  onChange={setProfile}
                  userEmail={userEmail}
                  avatarUrl={avatarUrl}
                  initials={initials}
                  memberSince={memberSince}
                  ordersCount={ordersCount}
                  wishlistCount={wishlistCount}
                />
              )}

              {activeSection === 'delivery' && (
                <DeliverySection
                  addresses={addresses}
                  onAddressesChange={setAddresses}
                  delivery={delivery}
                  onDeliveryChange={setDelivery}
                />
              )}

              {activeSection === 'spaces' && (
                <SpacesSection
                  rooms={rooms}
                  onRoomsChange={setRooms}
                  spaces={spaces}
                  onSpacesChange={setSpaces}
                />
              )}

              {activeSection === 'payments' && (
                <PaymentsSection
                  methods={methods}
                  onMethodsChange={setMethods}
                  paymentSettings={paymentSettings}
                  onPaymentSettingsChange={setPaymentSettings}
                  holderName={displayName}
                />
              )}

              {activeSection === 'warranties' && (
                <WarrantiesSection
                  warranty={warranty}
                  onWarrantyChange={setWarranty}
                />
              )}

              {activeSection === 'notifications' && (
                <NotificationsSection
                  notifications={notifications}
                  onNotificationsChange={setNotifications}
                />
              )}

              {activeSection === 'security' && (
                <SecuritySection
                  security={security}
                  onSecurityChange={setSecurity}
                  sessions={sessions}
                  onSessionsChange={setSessions}
                  userEmail={userEmail}
                  authProvider={authProvider}
                />
              )}
            </div>
          </div>
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

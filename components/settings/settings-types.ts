export type SettingsSectionId =
  | 'profile'
  | 'delivery'
  | 'spaces'
  | 'payments'
  | 'warranties'
  | 'notifications'
  | 'security'

export type ResidenceType = 'Apartment / High-rise' | 'Independent Villa' | 'Penthouse' | 'Studio / Loft'
export type ElevatorAccessType =
  | 'Freight / Service Lift'
  | 'Standard Passenger Lift'
  | 'Ground Floor'
  | 'Stairs Only'
export type DeliveryWindowType =
  | 'Morning (9 AM – 1 PM)'
  | 'Afternoon (1 PM – 5 PM)'
  | 'Evening (5 PM – 8 PM)'
  | 'Weekends Only'

export interface SavedAddress {
  id: string
  label: string
  recipientName: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pincode: string
  accessType: ElevatorAccessType
  floor: string
  gateInstructions: string
  isDefaultDelivery: boolean
  isDefaultBilling: boolean
}

export interface RoomSpace {
  id: string
  name: string
  dimensions: string
  wallMaterial: string
  maxTvSpan: string
  powerPoint: string
  notes: string
}

export interface SavedPaymentMethod {
  id: string
  type: 'card' | 'upi'
  title: string
  subtitle: string
  holderName: string
  last4?: string
  expiry?: string
  upiId?: string
  isDefault: boolean
}

export interface ActiveSessionItem {
  id: string
  device: string
  browser: string
  location: string
  lastActive: string
  isCurrent: boolean
}

export interface ProfileSettings {
  salutation: 'Mr.' | 'Ms.' | 'Dr.' | 'None'
  firstName: string
  lastName: string
  phone: string
  residenceType: ResidenceType
  city: string
  language: 'English (India)' | 'Hindi' | 'Kannada' | 'Tamil'
  unitSystem: 'Metric (cm / kg)' | 'Imperial (in / ft)'
}

export interface DeliverySettings {
  preferredWindow: DeliveryWindowType
  requireSignature: boolean
  whiteGloveUnboxing: boolean
  debrisHaulAway: boolean
  technicianInstallation: boolean
  gatePreApproval: boolean
  defaultGateNote: string
}

export interface SpacesSettings {
  styles: string[]
  materials: string[]
  hobUseRoomDims: boolean
  hobPrioritizeBee5Star: boolean
  hobSuggestComplements: boolean
}

export interface PaymentSettings {
  defaultEmiTenure: 'Full Payment' | '3 Months No-Cost' | '6 Months' | '12 Months'
  enableGstInvoice: boolean
  gstin: string
  companyName: string
  oneClickShopifyCheckout: boolean
}

export interface WarrantySettings {
  autoRegisterOem: boolean
  careReminders: boolean
  digitalCareManuals: boolean
  voltageSurgeAlerts: boolean
  defaultProtectionPlan: 'Included 2-Year Warranty' | '+1 Year Surge & Spill' | '+3 Year Comprehensive'
}

export interface NotificationSettings {
  orderDispatchEmail: boolean
  orderDispatchSms: boolean
  technicianWhatsapp: boolean
  backInStockAlerts: boolean
  wishlistPriceDrops: boolean
  showroomInvites: boolean
  seasonalLookbooks: boolean
}

export interface SecuritySettings {
  twoFactorEnabled: boolean
  loginAlerts: boolean
  allowAnalyticsPersonalization: boolean
}

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  salutation: 'None',
  firstName: '',
  lastName: '',
  phone: '+91 98450 24109',
  residenceType: 'Apartment / High-rise',
  city: 'Bengaluru, Karnataka',
  language: 'English (India)',
  unitSystem: 'Metric (cm / kg)',
}

export const INITIAL_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-home',
    label: 'Primary Residence',
    recipientName: 'ThreadHome Member',
    phone: '+91 98450 24109',
    line1: 'Apt 402, Palm Grove Residences, 12th Main',
    line2: 'HAL 2nd Stage, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    accessType: 'Freight / Service Lift',
    floor: '4th Floor',
    gateInstructions: 'MyGate pre-approved for ThreadHome logistics; use service lift near Tower B basement ramp.',
    isDefaultDelivery: true,
    isDefaultBilling: true,
  },
  {
    id: 'addr-studio',
    label: 'Design Studio',
    recipientName: 'ThreadHome Member',
    phone: '+91 98450 24109',
    line1: 'Floor 2, 100 Feet Road Commercial Wing',
    line2: 'Koramangala 4th Block',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560034',
    accessType: 'Standard Passenger Lift',
    floor: '2nd Floor',
    gateInstructions: 'Deliveries accepted between 10 AM and 6 PM (Mon–Sat). Call reception on arrival.',
    isDefaultDelivery: false,
    isDefaultBilling: false,
  },
]

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  preferredWindow: 'Morning (9 AM – 1 PM)',
  requireSignature: true,
  whiteGloveUnboxing: true,
  debrisHaulAway: true,
  technicianInstallation: true,
  gatePreApproval: true,
  defaultGateNote: 'Call 15 mins prior for service elevator unlock at Tower B lobby.',
}

export const INITIAL_SPACES: RoomSpace[] = [
  {
    id: 'room-living',
    name: 'Living Room',
    dimensions: '18 × 14 ft (5.5 × 4.3 m)',
    wallMaterial: 'Reinforced Brick & Plaster',
    maxTvSpan: 'Up to 65 in (165 cm)',
    powerPoint: '16A Surge Protected Dual Outlet',
    notes: 'South-facing tall windows — prefer anti-glare Neo QLED / matte finishes.',
  },
  {
    id: 'room-utility',
    name: 'Utility Balcony',
    dimensions: '8 × 5 ft (2.4 × 1.5 m)',
    wallMaterial: 'Semi-Covered Ceramic Tile',
    maxTvSpan: 'Max 680 mm washer width',
    powerPoint: '15A Weatherproof + Inlet Tap',
    notes: 'Hard water supply — prioritize built-in heater & hard-water wash drum.',
  },
]

export const AVAILABLE_STYLES = [
  'Warm Minimalist',
  'Japandi',
  'Contemporary Indian',
  'Mid-Century Modern',
  'Scandinavian',
  'Acoustic Lounge',
] as const

export const AVAILABLE_MATERIALS = [
  'Solid Teak & Walnut',
  'Onyx Matte Black',
  'Brushed Stainless Steel',
  'Travertine & Limestone',
  'Bouclé & Natural Linen',
  'Anodized Graphite',
] as const

export const DEFAULT_SPACES_SETTINGS: SpacesSettings = {
  styles: ['Warm Minimalist', 'Contemporary Indian', 'Japandi'],
  materials: ['Onyx Matte Black', 'Solid Teak & Walnut', 'Brushed Stainless Steel'],
  hobUseRoomDims: true,
  hobPrioritizeBee5Star: true,
  hobSuggestComplements: false,
}

export const INITIAL_PAYMENT_METHODS: SavedPaymentMethod[] = [
  {
    id: 'pm-card-1',
    type: 'card',
    title: 'HDFC Infinia Metal Visa',
    subtitle: 'Verified for 3 & 6 month No-Cost EMI',
    holderName: 'ThreadHome Member',
    last4: '4821',
    expiry: '08/29',
    isDefault: true,
  },
  {
    id: 'pm-upi-1',
    type: 'upi',
    title: 'Primary UPI ID',
    subtitle: 'Instant Shopify checkout verification',
    holderName: 'ThreadHome Member',
    upiId: 'member@okhdfcbank',
    isDefault: false,
  },
]

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  defaultEmiTenure: '3 Months No-Cost',
  enableGstInvoice: false,
  gstin: '',
  companyName: '',
  oneClickShopifyCheckout: true,
}

export const DEFAULT_WARRANTY_SETTINGS: WarrantySettings = {
  autoRegisterOem: true,
  careReminders: true,
  digitalCareManuals: true,
  voltageSurgeAlerts: false,
  defaultProtectionPlan: 'Included 2-Year Warranty',
}

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  orderDispatchEmail: true,
  orderDispatchSms: true,
  technicianWhatsapp: true,
  backInStockAlerts: true,
  wishlistPriceDrops: true,
  showroomInvites: false,
  seasonalLookbooks: false,
}

export const INITIAL_SESSIONS: ActiveSessionItem[] = [
  {
    id: 'sess-current',
    device: 'Windows Desktop',
    browser: 'Chrome 131',
    location: 'Bengaluru, India',
    lastActive: 'Active now',
    isCurrent: true,
  },
  {
    id: 'sess-mobile',
    device: 'iPhone 15 Pro',
    browser: 'Safari Mobile',
    location: 'Bengaluru, India',
    lastActive: '2 days ago',
    isCurrent: false,
  },
]

export const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  twoFactorEnabled: false,
  loginAlerts: true,
  allowAnalyticsPersonalization: true,
}

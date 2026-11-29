'use client'

import React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { CheckmarkCircle02Icon, Home01Icon, Mail01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TextMorph } from '@/components/ui/text-morph'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  MemberAvatar,
  SegmentedSelector,
  SettingsCard,
  SettingsSectionHeader,
} from '@/components/settings/settings-shared'
import type { ProfileSettings, ResidenceType } from '@/components/settings/settings-types'

interface ProfileSectionProps {
  profile: ProfileSettings
  onChange: (next: ProfileSettings) => void
  userEmail: string
  avatarUrl: string | null
  initials: string
  memberSince: string
  ordersCount: number
  wishlistCount: number
}

const SALUTATIONS = ['None', 'Mr.', 'Ms.', 'Dr.'] as const
const RESIDENCE_TYPES: ResidenceType[] = [
  'Apartment / High-rise',
  'Independent Villa',
  'Penthouse',
  'Studio / Loft',
]
const LANGUAGES = ['English (India)', 'Hindi', 'Kannada', 'Tamil'] as const
const UNIT_SYSTEMS = ['Metric (cm / kg)', 'Imperial (in / ft)'] as const

export function ProfileSection({
  profile,
  onChange,
  userEmail,
  avatarUrl,
  initials,
  memberSince,
  ordersCount,
  wishlistCount,
}: ProfileSectionProps) {
  const fullName = [
    profile.salutation !== 'None' ? profile.salutation : '',
    profile.firstName,
    profile.lastName,
  ]
    .filter(Boolean)
    .join(' ')
    .trim()

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    toast.success('Profile preferences saved', {
      description: 'Your personal identity and residence profile are up to date.',
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Profile & Home Identity"
        description="Manage how ThreadHome, delivery coordinators, and OEM installation engineers identify and reach you."
      />

      {/* Identity Overview Banner */}
      <SettingsCard
        title="Account Identity"
        description="Synced with your ThreadHome member profile"
      >
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <MemberAvatar
              avatarUrl={avatarUrl}
              alt={fullName || 'Member avatar'}
              initials={initials}
              size="lg"
            />
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="type-large-body font-medium text-foreground tracking-tight truncate">
                  <TextMorph>{fullName || 'ThreadHome Member'}</TextMorph>
                </p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#f5f3f0] text-neutral-700 border border-black/[0.04]">
                  <span>Since</span>
                  <TextMorph>{memberSince}</TextMorph>
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground truncate">
                <HugeiconsIcon icon={Mail01Icon} className="size-3.5 shrink-0" />
                <span className="truncate">{userEmail}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 sm:gap-8 border-t sm:border-t-0 sm:border-l border-gray-300 pt-4 sm:pt-0 sm:pl-6 shrink-0">
            <div className="flex flex-col">
              <span className="type-title font-medium text-foreground tabular-nums">
                <TextMorph>{ordersCount}</TextMorph>
              </span>
              <span className="type-body-12-400 text-muted-foreground">Orders</span>
            </div>
            <div className="flex flex-col">
              <span className="type-title font-medium text-foreground tabular-nums">
                <TextMorph>{wishlistCount}</TextMorph>
              </span>
              <span className="type-body-12-400 text-muted-foreground">Wished Items</span>
            </div>
          </div>
        </div>
      </SettingsCard>

      {/* Personal & Contact Form */}
      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <SettingsCard
          title="Personal Details"
          description="Used on GST tax invoices and technician arrival slips"
          headerAction={
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
              <TextMorph>{profile.residenceType}</TextMorph>
            </span>
          }
          footer={
            <>
              <span className="type-body-12-400 text-muted-foreground inline-flex items-center flex-wrap gap-x-1">
                <span>Preferences:</span>
                <TextMorph className="font-medium text-foreground">{profile.language}</TextMorph>
                <span>•</span>
                <TextMorph className="font-medium text-foreground">{profile.unitSystem}</TextMorph>
              </span>
              <Button
                type="submit"
                className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-5 active:scale-[0.97] transition-transform duration-150 cursor-pointer"
              >
                Save Changes
              </Button>
            </>
          }
        >
          <div className="p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label>Preferred Salutation</Label>
              <SegmentedSelector
                ariaLabel="Preferred Salutation"
                options={SALUTATIONS}
                value={profile.salutation}
                onChange={(salutation) => onChange({ ...profile, salutation })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-first-name">First name</Label>
                <Input
                  id="settings-first-name"
                  value={profile.firstName}
                  onChange={(e) => onChange({ ...profile, firstName: e.target.value })}
                  placeholder="First name"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-last-name">Last name</Label>
                <Input
                  id="settings-last-name"
                  value={profile.lastName}
                  onChange={(e) => onChange({ ...profile, lastName: e.target.value })}
                  placeholder="Last name"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-email">Account email</Label>
                <div className="relative">
                  <Input
                    id="settings-email"
                    value={userEmail}
                    disabled
                    className="pr-24"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5" />
                    Verified
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="settings-phone">Mobile number (India)</Label>
                <Input
                  id="settings-phone"
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => onChange({ ...profile, phone: e.target.value })}
                  placeholder="+91 98450 24109"
                  className="tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Residence & Architectural Type */}
          <div className="p-5 sm:p-6 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <HugeiconsIcon icon={Home01Icon} className="size-4 text-foreground" />
              <span className="type-small-body font-medium text-foreground">
                Residence Archetype
              </span>
            </div>
            <p className="type-small-body-14 text-muted-foreground">
              Helps Hob and our logistics team recommend compatible appliance sizing and corridor clearance.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
              {RESIDENCE_TYPES.map((type) => {
                const selected = profile.residenceType === type
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onChange({ ...profile, residenceType: type })}
                    className={cn(
                      'px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition-colors duration-150 cursor-pointer active:scale-[0.98]',
                      selected
                        ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                        : 'bg-white text-neutral-700 border-gray-200/80 hover:border-neutral-400 hover:bg-neutral-50/70'
                    )}
                  >
                    {type}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Regional & Measurement Units */}
          <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <Label>Preferred Communication Language</Label>
              <SegmentedSelector
                ariaLabel="Preferred Language"
                options={LANGUAGES}
                value={profile.language}
                onChange={(language) => onChange({ ...profile, language })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Dimension &amp; Capacity Units</Label>
              <SegmentedSelector
                ariaLabel="Dimension Units"
                options={UNIT_SYSTEMS}
                value={profile.unitSystem}
                onChange={(unitSystem) => {
                  onChange({ ...profile, unitSystem })
                  toast.success(`Dimension specs updated to ${unitSystem}`)
                }}
              />
            </div>
          </div>
        </SettingsCard>
      </form>
    </div>
  )
}

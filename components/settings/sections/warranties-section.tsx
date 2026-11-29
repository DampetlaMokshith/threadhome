'use client'

import React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Award01Icon, Wrench01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { TextMorph } from '@/components/ui/text-morph'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  SettingsCard,
  SettingsSectionHeader,
  SettingSwitchRow,
} from '@/components/settings/settings-shared'
import type { WarrantySettings } from '@/components/settings/settings-types'

interface WarrantiesSectionProps {
  warranty: WarrantySettings
  onWarrantyChange: (next: WarrantySettings) => void
}

const PROTECTION_PLANS: {
  id: WarrantySettings['defaultProtectionPlan']
  badge: string
  detail: string
}[] = [
  {
    id: 'Included 2-Year Warranty',
    badge: 'Complimentary',
    detail: 'Manufacturing defects, compressor & display panel coverage included on every order.',
  },
  {
    id: '+1 Year Surge & Spill',
    badge: 'Popular Add-On',
    detail: 'Adds monsoon voltage spike, accidental liquid spill, and hairline glass protection.',
  },
  {
    id: '+3 Year Comprehensive',
    badge: 'Zero-Deductible',
    detail: 'Covers parts, labor, doorstep engineer visits, and annual timber/appliance tune-ups.',
  },
]

export function WarrantiesSection({
  warranty,
  onWarrantyChange,
}: WarrantiesSectionProps) {
  const activeCareCount = [
    warranty.autoRegisterOem,
    warranty.careReminders,
    warranty.digitalCareManuals,
    warranty.voltageSurgeAlerts,
  ].filter(Boolean).length

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Warranty, Care &amp; Protection"
        description="Manage automatic OEM serial registration, seasonal maintenance alerts, and coverage defaults for furniture and appliances."
      />

      <SettingsCard
        title="Default Coverage Tier"
        description="Pre-selected protection plan applied when adding appliances or furniture to cart"
        headerAction={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60">
            <HugeiconsIcon icon={Award01Icon} className="size-3.5" />
            <TextMorph>{warranty.defaultProtectionPlan}</TextMorph>
          </span>
        }
        footer={
          <>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <HugeiconsIcon icon={Wrench01Icon} className="size-4 text-neutral-700" />
              <span className="inline-flex items-center gap-1 flex-wrap">
                <TextMorph className="font-medium text-foreground">{activeCareCount}</TextMorph>
                <span>of 4 care automations active</span>
              </span>
            </div>
            <Button
              type="button"
              onClick={() => toast.success('Warranty & care preferences saved')}
              className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-5 active:scale-[0.97] transition-transform duration-150 cursor-pointer"
            >
              Save Coverage
            </Button>
          </>
        }
      >
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {PROTECTION_PLANS.map((plan) => {
            const active = warranty.defaultProtectionPlan === plan.id
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() =>
                  onWarrantyChange({ ...warranty, defaultProtectionPlan: plan.id })
                }
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-xl border p-4 text-left transition-colors duration-150 cursor-pointer active:scale-[0.98]',
                  active
                    ? 'border-neutral-950 bg-neutral-50/70'
                    : 'border-gray-200/80 bg-white hover:border-gray-300'
                )}
              >
                <div className="flex flex-col gap-1.5">
                  <span
                    className={cn(
                      'w-fit inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border',
                      active
                        ? 'bg-neutral-950 text-white border-neutral-950'
                        : 'bg-neutral-100 text-neutral-700 border-neutral-200/70'
                    )}
                  >
                    {plan.badge}
                  </span>
                  <p className="type-small-body font-medium text-foreground mt-1">
                    {plan.id}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {plan.detail}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        <SettingSwitchRow
          id="war-auto-oem"
          title="Auto-Register Serial Numbers with Brand Portals"
          description="Submit model serials and purchase invoices to LG, Samsung, and artisan workshops within 48 hours of delivery."
          checked={warranty.autoRegisterOem}
          onCheckedChange={(autoRegisterOem) =>
            onWarrantyChange({ ...warranty, autoRegisterOem })
          }
        />

        <SettingSwitchRow
          id="war-care"
          title="6-Month Preventive Care &amp; Filter Reminders"
          description="Receive timely reminders for washing machine drum descaling, hard-water inlet filter rinses, and teak oil conditioning."
          checked={warranty.careReminders}
          onCheckedChange={(careReminders) =>
            onWarrantyChange({ ...warranty, careReminders })
          }
        />

        <SettingSwitchRow
          id="war-manuals"
          title="Attach Digital Care Guides &amp; Certificates to Orders"
          description="Keep downloadable material care PDFs and warranty cards accessible inside every Order Details page."
          checked={warranty.digitalCareManuals}
          onCheckedChange={(digitalCareManuals) =>
            onWarrantyChange({ ...warranty, digitalCareManuals })
          }
        />

        <SettingSwitchRow
          id="war-surge"
          title="Monsoon Grid Voltage Advisory"
          description="Notify if a newly purchased high-wattage appliance requires an external voltage stabilizer for your PIN code."
          checked={warranty.voltageSurgeAlerts}
          onCheckedChange={(voltageSurgeAlerts) =>
            onWarrantyChange({ ...warranty, voltageSurgeAlerts })
          }
        />
      </SettingsCard>
    </div>
  )
}

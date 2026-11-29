'use client'

import React, { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Add01Icon,
  Building02Icon,
  Delete02Icon,
  Location01Icon,
  TruckDeliveryIcon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { TextMorph } from '@/components/ui/text-morph'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  SegmentedSelector,
  SettingsCard,
  SettingsSectionHeader,
  SettingSwitchRow,
} from '@/components/settings/settings-shared'
import type {
  DeliverySettings,
  DeliveryWindowType,
  ElevatorAccessType,
  SavedAddress,
} from '@/components/settings/settings-types'

interface DeliverySectionProps {
  addresses: SavedAddress[]
  onAddressesChange: (next: SavedAddress[]) => void
  delivery: DeliverySettings
  onDeliveryChange: (next: DeliverySettings) => void
}

const DELIVERY_WINDOWS: DeliveryWindowType[] = [
  'Morning (9 AM – 1 PM)',
  'Afternoon (1 PM – 5 PM)',
  'Evening (5 PM – 8 PM)',
  'Weekends Only',
]

const ELEVATOR_OPTIONS: ElevatorAccessType[] = [
  'Freight / Service Lift',
  'Standard Passenger Lift',
  'Ground Floor',
  'Stairs Only',
]

export function DeliverySection({
  addresses,
  onAddressesChange,
  delivery,
  onDeliveryChange,
}: DeliverySectionProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [draft, setDraft] = useState({
    label: '',
    recipientName: '',
    phone: '+91 ',
    line1: '',
    line2: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '',
    floor: '2nd Floor',
    accessType: 'Freight / Service Lift' as ElevatorAccessType,
    gateInstructions: '',
  })

  const setDefaultDelivery = (id: string) => {
    onAddressesChange(
      addresses.map((addr) => ({ ...addr, isDefaultDelivery: addr.id === id }))
    )
    toast.success('Default delivery property updated')
  }

  const removeAddress = (id: string) => {
    const target = addresses.find((a) => a.id === id)
    if (addresses.length <= 1) {
      toast.info('Keep at least one delivery address on file')
      return
    }
    const next = addresses.filter((a) => a.id !== id)
    if (target?.isDefaultDelivery && next[0]) {
      next[0] = { ...next[0], isDefaultDelivery: true }
    }
    onAddressesChange(next)
    toast.success('Address removed', { description: target?.label })
  }

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft.label.trim() || !draft.line1.trim() || !draft.pincode.trim()) {
      toast.error('Please fill in label, street line, and PIN code')
      return
    }

    const created: SavedAddress = {
      id: `addr-${Date.now()}`,
      label: draft.label.trim(),
      recipientName: draft.recipientName.trim() || 'ThreadHome Member',
      phone: draft.phone.trim() || '+91 98450 24109',
      line1: draft.line1.trim(),
      line2: draft.line2.trim(),
      city: draft.city.trim() || 'Bengaluru',
      state: draft.state.trim() || 'Karnataka',
      pincode: draft.pincode.trim(),
      floor: draft.floor.trim() || 'Ground Floor',
      accessType: draft.accessType,
      gateInstructions: draft.gateInstructions.trim(),
      isDefaultDelivery: addresses.length === 0,
      isDefaultBilling: false,
    }

    onAddressesChange([...addresses, created])
    setAddOpen(false)
    setDraft({
      label: '',
      recipientName: '',
      phone: '+91 ',
      line1: '',
      line2: '',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '',
      floor: '2nd Floor',
      accessType: 'Freight / Service Lift',
      gateInstructions: '',
    })
    toast.success('Property address added', { description: created.label })
  }

  const activeLogisticsCount = [
    delivery.whiteGloveUnboxing,
    delivery.debrisHaulAway,
    delivery.technicianInstallation,
    delivery.gatePreApproval,
    delivery.requireSignature,
  ].filter(Boolean).length

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Delivery, Access & Installation"
        description="Configure saved properties, building lift clearance, white-glove unboxing, and OEM technician installation preferences."
        action={
          <Button
            type="button"
            onClick={() => setAddOpen(true)}
            className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 h-9 px-3.5 text-xs font-medium active:scale-[0.97] transition-transform duration-150 cursor-pointer"
          >
            <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
            Add Property Address
          </Button>
        }
      />

      {/* Saved Properties & Building Clearance */}
      <SettingsCard
        title="Saved Properties & Building Logistics"
        description="Each address stores lift capacity and society gate access for large furniture & appliances"
        headerAction={
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <TextMorph>{addresses.length}</TextMorph>
            <span>{addresses.length === 1 ? 'property' : 'properties'}</span>
          </span>
        }
      >
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={cn(
                'flex flex-col justify-between gap-4 rounded-xl border p-4 transition-colors duration-150',
                addr.isDefaultDelivery
                  ? 'border-neutral-900 bg-neutral-50/60'
                  : 'border-gray-200/80 bg-white hover:border-gray-300'
              )}
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="size-8 border-black/[0.04] flex items-center justify-center shrink-0">
                      <HugeiconsIcon icon={Location01Icon} className="size-5 text-neutral-700" />
                    </div>
                    <div className="min-w-0">
                      <p className="type-small-body font-medium text-foreground truncate">
                        {addr.label}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {addr.recipientName}
                      </p>
                    </div>
                  </div>

                  {addr.isDefaultDelivery && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60 shrink-0">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Default
                    </span>
                  )}
                </div>

                <div className="text-sm text-neutral-600 leading-relaxed">
                  <p>{addr.line1}</p>
                  {addr.line2 && <p>{addr.line2}</p>}
                  <p className="tabular-nums">
                    {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1 tabular-nums">{addr.phone}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-neutral-100 text-neutral-700">
                    <HugeiconsIcon icon={Building02Icon} className="size-4" />
                    {addr.accessType}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-neutral-100 text-neutral-700">
                    {addr.floor}
                  </span>
                </div>

                {addr.gateInstructions && (
                  <p className="text-xs text-muted-foreground bg-white/80 border border-gray-100 rounded-lg px-2.5 py-2">
                    {addr.gateInstructions}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                {!addr.isDefaultDelivery ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDefaultDelivery(addr.id)}
                    className="h-8 text-xs rounded-lg active:scale-[0.97] cursor-pointer"
                  >
                    Set as Default
                  </Button>
                ) : (
                  <span className="text-xs font-medium text-neutral-500">
                    Primary dispatch address
                  </span>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removeAddress(addr.id)}
                  aria-label={`Remove ${addr.label}`}
                  className="text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </SettingsCard>

      {/* White-Glove & Installation Rules */}
      <SettingsCard
        title="White-Glove &amp; Technician Protocol"
        description="Applied automatically during express checkout across India (2–4 business days)"
        headerAction={
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <TextMorph>{activeLogisticsCount}</TextMorph>
            <span>of 5 enabled</span>
          </span>
        }
        footer={
          <>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <HugeiconsIcon icon={TruckDeliveryIcon} className="size-4 text-neutral-700" />
              <span className="inline-flex items-center gap-1 flex-wrap">
                <span>Window:</span>
                <TextMorph className="font-medium text-foreground">{delivery.preferredWindow}</TextMorph>
              </span>
            </div>
            <Button
              type="button"
              onClick={() =>
                toast.success('Delivery & installation preferences saved')
              }
              className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-5 active:scale-[0.97] transition-transform duration-150 cursor-pointer"
            >
              Save Protocol
            </Button>
          </>
        }
      >
        <div className="p-5 sm:p-6 flex flex-col gap-3">
          <Label>Preferred Delivery &amp; Technician Window</Label>
          <SegmentedSelector
            ariaLabel="Preferred Delivery Window"
            options={DELIVERY_WINDOWS}
            value={delivery.preferredWindow}
            onChange={(preferredWindow) =>
              onDeliveryChange({ ...delivery, preferredWindow })
            }
          />
        </div>

        <SettingSwitchRow
          id="del-unbox"
          title="Room-of-Choice Placement &amp; Unboxing"
          description="Our delivery team carries heavy appliances and furniture to your exact room and levels legs on placement."
          badge="White-Glove"
          checked={delivery.whiteGloveUnboxing}
          onCheckedChange={(whiteGloveUnboxing) =>
            onDeliveryChange({ ...delivery, whiteGloveUnboxing })
          }
        />

        <SettingSwitchRow
          id="del-debris"
          title="Packaging &amp; Wooden Crate Removal"
          description="Take away foam, corrugated cartons, and wooden crating immediately after inspection."
          checked={delivery.debrisHaulAway}
          onCheckedChange={(debrisHaulAway) =>
            onDeliveryChange({ ...delivery, debrisHaulAway })
          }
        />

        <SettingSwitchRow
          id="del-tech"
          title="Auto-Schedule Authorized Installation"
          description="Book OEM wall-mounting for smart TVs or water inlet/drain calibration for washing machines within 24h of delivery."
          badge="Free Setup"
          checked={delivery.technicianInstallation}
          onCheckedChange={(technicianInstallation) =>
            onDeliveryChange({ ...delivery, technicianInstallation })
          }
        />

        <SettingSwitchRow
          id="del-gate"
          title="Society Gate / MyGate Pre-Approval"
          description="Dispatch vehicle plate and technician ID 2 hours ahead so apartment security clears entry without calls."
          checked={delivery.gatePreApproval}
          onCheckedChange={(gatePreApproval) =>
            onDeliveryChange({ ...delivery, gatePreApproval })
          }
        />

        <SettingSwitchRow
          id="del-sig"
          title="Require OTP &amp; Signature on Handover"
          description="Disallow unattended doorstep drops for high-value appliances and electronics."
          checked={delivery.requireSignature}
          onCheckedChange={(requireSignature) =>
            onDeliveryChange({ ...delivery, requireSignature })
          }
        />

        <div className="p-5 sm:p-6 flex flex-col gap-2">
          <Label htmlFor="del-gate-note">Default Gate &amp; Service Elevator Note</Label>
          <Input
            id="del-gate-note"
            value={delivery.defaultGateNote}
            onChange={(e) =>
              onDeliveryChange({ ...delivery, defaultGateNote: e.target.value })
            }
            placeholder="e.g. Gate code, freight elevator dimensions, security intercom..."
          />
        </div>
      </SettingsCard>

      {/* Add Address Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg font-switzer">
          <DialogHeader>
            <DialogTitle>Add Property Address</DialogTitle>
            <DialogDescription>
              Include floor and elevator details so heavy furniture and appliances arrive smoothly.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddAddress} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-label">Property Label</Label>
                <Input
                  id="addr-label"
                  placeholder="e.g. Vacation Villa, Penthouse"
                  value={draft.label}
                  onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-recipient">Recipient Name</Label>
                <Input
                  id="addr-recipient"
                  placeholder="Full name"
                  value={draft.recipientName}
                  onChange={(e) => setDraft({ ...draft, recipientName: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="addr-line1">Flat / House No., Building &amp; Street</Label>
              <Input
                id="addr-line1"
                placeholder="Apt 7B, Horizon Residences, Lavelle Road"
                value={draft.line1}
                onChange={(e) => setDraft({ ...draft, line1: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-city">City</Label>
                <Input
                  id="addr-city"
                  value={draft.city}
                  onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-pin">PIN Code</Label>
                <Input
                  id="addr-pin"
                  placeholder="560001"
                  maxLength={6}
                  className="tabular-nums"
                  value={draft.pincode}
                  onChange={(e) => setDraft({ ...draft, pincode: e.target.value })}
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5 col-span-2 sm:col-span-1">
                <Label htmlFor="addr-floor">Floor</Label>
                <Input
                  id="addr-floor"
                  value={draft.floor}
                  onChange={(e) => setDraft({ ...draft, floor: e.target.value })}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Building Elevator Clearance</Label>
              <SegmentedSelector
                ariaLabel="Building Elevator Clearance"
                options={ELEVATOR_OPTIONS}
                value={draft.accessType}
                onChange={(accessType) => setDraft({ ...draft, accessType })}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="addr-notes">Access &amp; Gate Notes</Label>
              <Input
                id="addr-notes"
                placeholder="Service lift hours, intercom number, loading bay..."
                value={draft.gateInstructions}
                onChange={(e) => setDraft({ ...draft, gateInstructions: e.target.value })}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                className="rounded-xl cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer"
              >
                Save Property
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

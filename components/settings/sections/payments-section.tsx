'use client'

import React, { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Add01Icon,
  CreditCardIcon,
  Delete02Icon,
  Invoice01Icon,
  SmartPhone01Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { CreditCardGlass } from '@/components/ui/credit-card-glass'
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
  PaymentSettings,
  SavedPaymentMethod,
} from '@/components/settings/settings-types'

interface PaymentsSectionProps {
  methods: SavedPaymentMethod[]
  onMethodsChange: (next: SavedPaymentMethod[]) => void
  paymentSettings: PaymentSettings
  onPaymentSettingsChange: (next: PaymentSettings) => void
  holderName: string
}

const EMI_OPTIONS = [
  'Full Payment',
  '3 Months No-Cost',
  '6 Months',
  '12 Months',
] as const

export function PaymentsSection({
  methods,
  onMethodsChange,
  paymentSettings,
  onPaymentSettingsChange,
  holderName,
}: PaymentsSectionProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [draftType, setDraftType] = useState<'card' | 'upi'>('upi')
  const [draftValue, setDraftValue] = useState('')
  const [draftLabel, setDraftLabel] = useState('')
  const [draftExpiry, setDraftExpiry] = useState('09/30')

  const primaryCard = methods.find((m) => m.type === 'card' && m.isDefault) ??
    methods.find((m) => m.type === 'card') ?? {
      holderName,
      last4: '4821',
      expiry: '08/29',
    }

  const handleSetDefault = (id: string) => {
    onMethodsChange(methods.map((m) => ({ ...m, isDefault: m.id === id })))
    toast.success('Default payment method updated')
  }

  const handleAddMethod = (e: React.FormEvent) => {
    e.preventDefault()
    if (!draftValue.trim()) {
      toast.error(
        draftType === 'upi' ? 'Enter a valid UPI ID' : 'Enter the last 4 card digits'
      )
      return
    }

    const created: SavedPaymentMethod =
      draftType === 'upi'
        ? {
            id: `pm-${Date.now()}`,
            type: 'upi',
            title: draftLabel.trim() || 'Personal UPI',
            subtitle: 'Verified instant UPI collect',
            holderName,
            upiId: draftValue.trim(),
            isDefault: false,
          }
        : {
            id: `pm-${Date.now()}`,
            type: 'card',
            title: draftLabel.trim() || 'Saved Credit Card',
            subtitle: 'Eligible for No-Cost EMI',
            holderName,
            last4: draftValue.replace(/\D/g, '').slice(-4).padStart(4, '4'),
            expiry: draftExpiry.trim() || '09/30',
            isDefault: false,
          }

    onMethodsChange([...methods, created])
    setAddOpen(false)
    setDraftValue('')
    setDraftLabel('')
    toast.success('Payment method saved', { description: created.title })
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Payments, EMI &amp; GST Billing"
        description="Manage vaulted cards, verified UPI IDs, No-Cost EMI preferences, and corporate GST tax invoices."
        action={
          <Button
            type="button"
            onClick={() => setAddOpen(true)}
            className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 h-9 px-3.5 text-xs font-medium active:scale-[0.97] transition-transform duration-150 cursor-pointer"
          >
            <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
            Add Method
          </Button>
        }
      />

      {/* Vaulted Methods & Glass Card Preview */}
      <SettingsCard
        title="Saved Payment Instruments"
        description="Processed securely via Shopify Checkout &amp; RBI-compliant tokenization"
        headerAction={
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <TextMorph>{methods.length}</TextMorph>
            <span>{methods.length === 1 ? 'method' : 'methods'}</span>
          </span>
        }
      >
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-6 items-center">
          <CreditCardGlass
            className="mx-auto lg:mx-0"
            holderName={holderName}
            cardNumber={`4532 •••• •••• ${primaryCard.last4 || '4821'}`}
            expiryDate={primaryCard.expiry || '08/29'}
            tier="Platinum"
          />

          <div className="flex flex-col gap-3 min-w-0">
            {methods.map((method) => (
              <div
                key={method.id}
                className={cn(
                  'flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors',
                  method.isDefault
                    ? 'border-neutral-900 bg-neutral-50/60'
                    : 'border-gray-200/80 bg-white hover:border-gray-300'
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-9 rounded-lg bg-[#f5f3f0] border border-black/[0.04] flex items-center justify-center shrink-0">
                    <HugeiconsIcon
                      icon={method.type === 'card' ? CreditCardIcon : SmartPhone01Icon}
                      className="size-4 text-neutral-900"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="type-small-body font-medium text-foreground truncate">
                        {method.title}
                      </p>
                      <span className="text-xs text-neutral-500 tabular-nums">
                        {method.type === 'card' ? `•••• ${method.last4}` : method.upiId}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {method.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {method.isDefault ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Default
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleSetDefault(method.id)}
                      className="h-8 text-xs rounded-lg active:scale-[0.97] cursor-pointer"
                    >
                      Make Default
                    </Button>
                  )}

                  {methods.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => {
                        onMethodsChange(methods.filter((m) => m.id !== method.id))
                        toast.success('Payment method removed')
                      }}
                      aria-label={`Remove ${method.title}`}
                      className="text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </SettingsCard>

      {/* EMI & GST Tax Invoice Card */}
      <SettingsCard
        title="EMI Plans &amp; GST Business Invoicing"
        description="Pre-select installment preferences and B2B GST Input Tax Credit details"
        headerAction={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <HugeiconsIcon icon={Invoice01Icon} className="size-3.5 text-neutral-600" />
            <TextMorph>
              {paymentSettings.enableGstInvoice ? 'GSTIN Active' : 'Personal Billing'}
            </TextMorph>
          </span>
        }
        footer={
          <>
            <span className="type-body-12-400 text-muted-foreground inline-flex items-center gap-1 flex-wrap">
              <span>Selected plan:</span>
              <TextMorph className="font-medium text-foreground">{paymentSettings.defaultEmiTenure}</TextMorph>
            </span>
            <Button
              type="button"
              onClick={() => toast.success('Billing & EMI preferences updated')}
              className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-5 active:scale-[0.97] transition-transform duration-150 cursor-pointer"
            >
              Save Billing
            </Button>
          </>
        }
      >
        <div className="p-5 sm:p-6 flex flex-col gap-3">
          <Label>Default Installment Preference (Orders above ₹15,000)</Label>
          <SegmentedSelector
            ariaLabel="Default EMI Tenure"
            options={EMI_OPTIONS}
            value={paymentSettings.defaultEmiTenure}
            onChange={(defaultEmiTenure) =>
              onPaymentSettingsChange({ ...paymentSettings, defaultEmiTenure })
            }
          />
        </div>

        <SettingSwitchRow
          id="pay-express"
          title="Express Shopify Tokenized Checkout"
          description="Pre-fill saved shipping address and default card for faster checkout."
          checked={paymentSettings.oneClickShopifyCheckout}
          onCheckedChange={(oneClickShopifyCheckout) =>
            onPaymentSettingsChange({ ...paymentSettings, oneClickShopifyCheckout })
          }
        />

        <SettingSwitchRow
          id="pay-gst"
          title="Include GSTIN for Input Tax Credit"
          description="Attach your registered business GSTIN to every appliance and furniture invoice."
          badge="B2B India"
          checked={paymentSettings.enableGstInvoice}
          onCheckedChange={(enableGstInvoice) =>
            onPaymentSettingsChange({ ...paymentSettings, enableGstInvoice })
          }
        />

        {paymentSettings.enableGstInvoice && (
          <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-neutral-50/40">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pay-gstin">15-Digit GSTIN</Label>
              <Input
                id="pay-gstin"
                placeholder="29AABCT1332L1ZZ"
                maxLength={15}
                value={paymentSettings.gstin}
                onChange={(e) =>
                  onPaymentSettingsChange({
                    ...paymentSettings,
                    gstin: e.target.value.toUpperCase(),
                  })
                }
                className="uppercase tabular-nums"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pay-company">Registered Legal Business Name</Label>
              <Input
                id="pay-company"
                placeholder="Studio / Company Pvt. Ltd."
                value={paymentSettings.companyName}
                onChange={(e) =>
                  onPaymentSettingsChange({
                    ...paymentSettings,
                    companyName: e.target.value,
                  })
                }
              />
            </div>
          </div>
        )}
      </SettingsCard>

      {/* Add Payment Method Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md font-switzer">
          <DialogHeader>
            <DialogTitle>Add Payment Method</DialogTitle>
            <DialogDescription>
              Save a UPI handle or tokenized card reference for faster checkout.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddMethod} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Method Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {(['upi', 'card'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDraftType(type)}
                    className={cn(
                      'py-2 px-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer',
                      draftType === type
                        ? 'bg-neutral-950 text-white border-neutral-950'
                        : 'bg-white text-neutral-700 border-gray-200 hover:bg-neutral-50'
                    )}
                  >
                    {type === 'upi' ? 'UPI ID' : 'Credit / Debit Card'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pm-label">Nickname</Label>
              <Input
                id="pm-label"
                placeholder={draftType === 'upi' ? 'e.g. HDFC UPI' : 'e.g. ICICI Sapphiro'}
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pm-val">
                {draftType === 'upi' ? 'UPI Handle' : 'Last 4 Digits'}
              </Label>
              <Input
                id="pm-val"
                placeholder={draftType === 'upi' ? 'name@okaxis' : '8812'}
                maxLength={draftType === 'card' ? 4 : 64}
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value)}
                required
              />
            </div>

            {draftType === 'card' && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pm-exp">Expiry (MM/YY)</Label>
                <Input
                  id="pm-exp"
                  placeholder="09/30"
                  maxLength={5}
                  value={draftExpiry}
                  onChange={(e) => setDraftExpiry(e.target.value)}
                />
              </div>
            )}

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
                Save Method
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

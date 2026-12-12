'use client'

import React from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Notification02Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import BellToggle from '@/components/ui/bell-toggle'
import { TextMorph } from '@/components/ui/text-morph'
import { toast } from 'sonner'
import {
  SettingsCard,
  SettingsSectionHeader,
  SettingSwitchRow,
} from '@/components/settings/settings-shared'
import type { NotificationSettings } from '@/components/settings/settings-types'

interface NotificationsSectionProps {
  notifications: NotificationSettings
  onNotificationsChange: (next: NotificationSettings) => void
}

export function NotificationsSection({
  notifications,
  onNotificationsChange,
}: NotificationsSectionProps) {
  const handleTogglePromos = (enablePromos: boolean) => {
    onNotificationsChange({
      ...notifications,
      backInStockAlerts: enablePromos,
      wishlistPriceDrops: enablePromos,
      showroomInvites: enablePromos,
      seasonalLookbooks: enablePromos,
    })
    if (enablePromos) {
      toast.success('Promotional updates enabled', {
        description: 'Back-in-stock, wishlist price drop, and showroom alerts are active.',
      })
    } else {
      toast.success('Unsubscribed from promotional updates', {
        description: 'Operational delivery and warranty alerts remain active.',
      })
    }
  }

  const opsActiveCount = [
    notifications.orderDispatchEmail,
    notifications.orderDispatchSms,
    notifications.technicianWhatsapp,
  ].filter(Boolean).length

  const promoActiveCount = [
    notifications.backInStockAlerts,
    notifications.wishlistPriceDrops,
    notifications.showroomInvites,
    notifications.seasonalLookbooks,
  ].filter(Boolean).length

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Notifications &amp; Concierge"
        description="Control real-time dispatch tracking, technician WhatsApp updates, wishlist price alerts, and showroom invitations."
        action={
          <BellToggle
            offLabel="Enable promos"
            onLabel="Promos active"
            label="Toggle promotional notifications"
            color="#ffffff"
            background="#18181b"
            onColor="#18181b"
            onBackground="#f5f3f0"
            size="sm"
            radius={10}
            count={promoActiveCount}
            badge
            badgeColor="#18181b"
            badgeTextColor="#ffffff"
            waves
            pressed={promoActiveCount > 0}
            onChange={handleTogglePromos}
          />
        }
      />

      {/* Operational Logistics & Service */}
      <SettingsCard
        title="Orders, Dispatch &amp; Installation Updates"
        description="Essential logistics touchpoints for your purchases"
        headerAction={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <HugeiconsIcon icon={Notification02Icon} className="size-3.5 text-neutral-600" />
            <span className="inline-flex items-center gap-1">
              <TextMorph>{opsActiveCount}</TextMorph>
              <span>/3 active</span>
            </span>
          </span>
        }
      >
        <SettingSwitchRow
          id="notif-dispatch-email"
          title="Order Confirmation, Invoice &amp; Dispatch Emails"
          description="GST tax invoices, carrier air-waybill numbers, and 7-day return receipts sent to your inbox."
          badge="Recommended"
          checked={notifications.orderDispatchEmail}
          onCheckedChange={(orderDispatchEmail) =>
            onNotificationsChange({ ...notifications, orderDispatchEmail })
          }
        />

        <SettingSwitchRow
          id="notif-dispatch-sms"
          title="SMS Delivery Window &amp; Handover OTP"
          description="Live 2-hour arrival ETA alerts and secure verification codes before unloading."
          checked={notifications.orderDispatchSms}
          onCheckedChange={(orderDispatchSms) =>
            onNotificationsChange({ ...notifications, orderDispatchSms })
          }
        />

        <SettingSwitchRow
          id="notif-tech-wa"
          title="WhatsApp Technician &amp; Installation Coordination"
          description="Instant scheduling messages and technician live location links for TV mounting and plumbing setup."
          checked={notifications.technicianWhatsapp}
          onCheckedChange={(technicianWhatsapp) =>
            onNotificationsChange({ ...notifications, technicianWhatsapp })
          }
        />
      </SettingsCard>

      {/* Catalog & Editorial */}
      <SettingsCard
        title="Curated Catalog &amp; Editorial"
        description="Quiet notifications matched to your wishlist and saved room aesthetics"
        headerAction={
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <TextMorph>{promoActiveCount}</TextMorph>
            <span>/4 active</span>
          </span>
        }
        footer={
          <>
            <span className="type-body-12-400 text-muted-foreground">
              We cap editorial emails to at most two curated dispatches per month.
            </span>
            <Button
              type="button"
              onClick={() => toast.success('Notification channels updated')}
              className="rounded-xl bg-neutral-950 text-white hover:bg-neutral-800 px-5 active:scale-[0.97] transition-transform duration-150 cursor-pointer"
            >
              Save Notifications
            </Button>
          </>
        }
      >
        <SettingSwitchRow
          id="notif-restock"
          title="Back-in-Stock &amp; Limited Finish Alerts"
          description="Get notified when out-of-stock timber finishes or flagship QLED panels return."
          checked={notifications.backInStockAlerts}
          onCheckedChange={(backInStockAlerts) =>
            onNotificationsChange({ ...notifications, backInStockAlerts })
          }
        />

        <SettingSwitchRow
          id="notif-price-drop"
          title="Wishlist Price Drop &amp; Bank EMI Offers"
          description="Alerts when an item saved in your wishlist receives seasonal pricing or No-Cost EMI."
          checked={notifications.wishlistPriceDrops}
          onCheckedChange={(wishlistPriceDrops) =>
            onNotificationsChange({ ...notifications, wishlistPriceDrops })
          }
        />

        <SettingSwitchRow
          id="notif-showroom"
          title="Indiranagar Showroom Previews"
          description="Invitations to private weekend material viewings and new collection showcases in Bengaluru."
          checked={notifications.showroomInvites}
          onCheckedChange={(showroomInvites) =>
            onNotificationsChange({ ...notifications, showroomInvites })
          }
        />

        <SettingSwitchRow
          id="notif-lookbook"
          title="Seasonal Home &amp; Appliance Digest"
          description="Thoughtful architectural lookbooks, energy guides, and maintenance checklists."
          checked={notifications.seasonalLookbooks}
          onCheckedChange={(seasonalLookbooks) =>
            onNotificationsChange({ ...notifications, seasonalLookbooks })
          }
        />
      </SettingsCard>
    </div>
  )
}

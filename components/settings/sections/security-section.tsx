'use client'

import React, { useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Download01Icon,
  LaptopIcon,
  LockIcon,
  Shield01Icon,
} from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import HoldButton from '@/components/HoldButton'
import { TextMorph } from '@/components/ui/text-morph'
import { toast } from 'sonner'
import {
  SettingsCard,
  SettingsSectionHeader,
  SettingSwitchRow,
} from '@/components/settings/settings-shared'
import type {
  ActiveSessionItem,
  SecuritySettings,
} from '@/components/settings/settings-types'

interface SecuritySectionProps {
  security: SecuritySettings
  onSecurityChange: (next: SecuritySettings) => void
  sessions: ActiveSessionItem[]
  onSessionsChange: (next: ActiveSessionItem[]) => void
  userEmail: string
  authProvider: string
}

export function SecuritySection({
  security,
  onSecurityChange,
  sessions,
  onSessionsChange,
  userEmail,
  authProvider,
}: SecuritySectionProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const handlePasswordResetNotice = () => {
    toast.success('Password reset link queued', {
      description: `Check ${userEmail} if you want to update your credentials.`,
    })
  }

  const handleRevokeOtherSessions = () => {
    onSessionsChange(sessions.filter((s) => s.isCurrent))
    toast.success('Other sessions signed out', {
      description: 'Only your current browser session remains active.',
    })
  }

  const handleExportArchive = () => {
    toast.success('Account archive prepared', {
      description: 'Your orders, GST invoices, and saved space specs are ready for export.',
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsSectionHeader
        title="Privacy, Security &amp; Data"
        description="Manage sign-in providers, two-factor verification, active device sessions, and personal data exports."
      />

      {/* Authentication & Sign-in Controls */}
      <SettingsCard
        title="Authentication &amp; Two-Factor Verification"
        description="Keep your order history, vaulted cards, and address book protected"
        headerAction={
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
            <TextMorph>{security.twoFactorEnabled ? '2FA Enabled' : 'Standard Auth'}</TextMorph>
          </span>
        }
      >
        <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-9 flex items-center justify-center shrink-0">
              <HugeiconsIcon icon={LockIcon} className="size-6 text-neutral-700" />
            </div>
            <div>
              <p className="type-small-body font-medium text-foreground">
                Sign-in Provider &amp; Credentials
              </p>
              <p className="text-xs text-muted-foreground">
                Signed in via <span className="font-medium text-foreground">{authProvider}</span> ({userEmail})
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePasswordResetNotice}
            className="h-8 text-xs rounded-lg active:scale-[0.97] cursor-pointer shrink-0"
          >
            Send Password Reset Link
          </Button>
        </div>

        <SettingSwitchRow
          id="sec-2fa"
          title="Two-Factor Authentication (2FA)"
          description="Require a one-time authenticator or SMS verification code when signing in from a new browser."
          checked={security.twoFactorEnabled}
          onCheckedChange={(twoFactorEnabled) => {
            onSecurityChange({ ...security, twoFactorEnabled })
            toast.success(
              twoFactorEnabled
                ? 'Two-factor verification enabled'
                : 'Two-factor verification disabled'
            )
          }}
        />

        <SettingSwitchRow
          id="sec-alerts"
          title="New Device Sign-In Security Alerts"
          description="Receive an email notice whenever your ThreadHome account is accessed from an unfamiliar city or browser."
          checked={security.loginAlerts}
          onCheckedChange={(loginAlerts) =>
            onSecurityChange({ ...security, loginAlerts })
          }
        />

        <SettingSwitchRow
          id="sec-privacy"
          title="Personalized Catalog &amp; Hob Memory"
          description="Allow ThreadHome to refine browsing order and Hob guidance based on your saved room preferences."
          checked={security.allowAnalyticsPersonalization}
          onCheckedChange={(allowAnalyticsPersonalization) =>
            onSecurityChange({ ...security, allowAnalyticsPersonalization })
          }
        />
      </SettingsCard>

      {/* Active Sessions */}
      <SettingsCard
        title="Active Device Sessions"
        description="Browsers and devices currently authorized to access your ThreadHome account"
        headerAction={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#f5f3f0] text-neutral-800 border border-black/[0.04]">
              <TextMorph>{sessions.length}</TextMorph>
              <span>{sessions.length === 1 ? 'session' : 'sessions'}</span>
            </span>
            {sessions.some((s) => !s.isCurrent) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRevokeOtherSessions}
                className="h-8 text-xs rounded-lg active:scale-[0.97] cursor-pointer"
              >
                Sign Out Other Devices
              </Button>
            )}
          </div>
        }
      >
        {sessions.map((session) => (
          <div
            key={session.id}
            className="px-5 py-4 sm:px-6 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9  bg-white flex items-center justify-center shrink-0">
                <HugeiconsIcon icon={LaptopIcon} className="size-6 text-neutral-700" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="type-small-body font-medium text-foreground">
                    {session.device} • {session.browser}
                  </p>
                  {session.isCurrent && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      This Device
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {session.location} • {session.lastActive}
                </p>
              </div>
            </div>

            {!session.isCurrent && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onSessionsChange(sessions.filter((s) => s.id !== session.id))
                  toast.success(`Signed out ${session.device}`)
                }}
                className="text-xs text-neutral-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer shrink-0"
              >
                Revoke
              </Button>
            )}
          </div>
        ))}
      </SettingsCard>

      {/* Data Export & Account Deletion */}
      <SettingsCard
        title="Data Portability &amp; Account Closure"
        description="Download your purchase archive or permanently schedule account deletion"
        tone="danger"
        headerAction={
          <HugeiconsIcon icon={Shield01Icon} className="size-5 text-rose-600" />
        }
      >
        <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <p className="type-small-body font-medium text-foreground">
              Download Personal Archive &amp; Invoices
            </p>
            <p className="type-small-body-14 text-muted-foreground">
              Export your complete ThreadHome order history, warranty serials, and saved properties.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleExportArchive}
            className="rounded-xl h-9 text-xs font-medium shrink-0 active:scale-[0.97] cursor-pointer"
          >
            <HugeiconsIcon icon={Download01Icon} className="size-3.5" />
            Export Archive
          </Button>
        </div>

        <div className="px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <p className="type-small-body font-medium text-rose-950">
              Delete ThreadHome Account
            </p>
            <p className="type-small-body-14 text-muted-foreground">
              Permanently erase saved addresses, wishlist items, and room profiles. Active OEM warranties stay honored via invoice ID.
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            onClick={() => setDeleteDialogOpen(true)}
            className="rounded-xl h-9 text-xs font-medium shrink-0 active:scale-[0.97] cursor-pointer"
          >
            Delete Account
          </Button>
        </div>
      </SettingsCard>

      {/* Hold-to-Delete Confirmation Dialog matching SignOutDialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader className="items-start text-left">
            <AlertDialogTitle className="text-left font-medium tracking-tight text-neutral-900">
              Permanently delete your account?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-left text-sm text-neutral-500">
              This removes your saved spaces, address book, and profile preferences. Warranty invoices remain valid with our support desk.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
            <AlertDialogCancel
              onClick={() => setDeleteDialogOpen(false)}
              className="w-full rounded-[14px] border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 font-medium h-11 text-[15px] transition-colors cursor-pointer"
            >
              Cancel
            </AlertDialogCancel>
            <HoldButton
              doneLabel="Requested"
              backgroundColor="#27272a"
              fillColor="#ef4444"
              textColor="#f5f5f5"
              fillTextColor="#ffffff"
              size="md"
              radius={14}
              fillDirection="right"
              holdTime={2000}
              releaseTime={200}
              pressScale={0.97}
              wave
              waveAmplitude={6}
              glow
              resetAfter={1200}
              onHold={() => {
                setTimeout(() => {
                  setDeleteDialogOpen(false)
                  toast.info('Account closure request previewed', {
                    description: 'No account data was modified in this UI preview.',
                  })
                }, 350)
              }}
              onTap={() => {
                toast.info('Press and hold to confirm')
              }}
              className="w-full"
            >
              Hold to delete
            </HoldButton>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

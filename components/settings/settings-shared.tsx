'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import { CheckmarkBadge01Icon } from '@hugeicons/core-free-icons'
import { Switch } from '@/components/ui/switch'
import { TextMorph } from '@/components/ui/text-morph'
import { cn } from '@/lib/utils'

interface SettingsSectionHeaderProps {
  title: string
  description: string
  action?: React.ReactNode
}

export function SettingsSectionHeader({
  title,
  description,
  action,
}: SettingsSectionHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-5">
      <div className="flex flex-col gap-1">
        <h2 className="type-title text-foreground font-medium tracking-tight">
          {title}
        </h2>
        <p className="type-small-body-14 text-muted-foreground max-w-2xl">
          {description}
        </p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

interface SettingsCardProps {
  title: string
  description?: string
  headerAction?: React.ReactNode
  footer?: React.ReactNode
  children: React.ReactNode
  className?: string
  tone?: 'default' | 'danger'
}

/**
 * Matches ThreadHome's `/orders` & `/orders/[orderId]` card grammar:
 * rounded-2xl container, subtle neutral-50 header strip, hairline borders & dividers.
 */
export function SettingsCard({
  title,
  description,
  headerAction,
  footer,
  children,
  className,
  tone = 'default',
}: SettingsCardProps) {
  return (
    <section
      className={cn(
        'bg-white rounded-2xl overflow-hidden shadow-xs border',
        tone === 'danger' ? 'border-rose-200/80' : 'border-gray-200/80',
        className
      )}
    >
      <div
        className={cn(
          'px-5 py-4 sm:px-6 border-b flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between',
          tone === 'danger'
            ? 'bg-rose-50/50 border-rose-100'
            : 'bg-neutral-50/80 border-gray-200/70'
        )}
      >
        <div className="flex flex-col gap-0.5">
          <h3
            className={cn(
              'type-large-body font-medium tracking-tight',
              tone === 'danger' ? 'text-rose-950' : 'text-foreground'
            )}
          >
            {title}
          </h3>
          {description && (
            <p className="type-small-body-14 text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      <div className="divide-y divide-gray-100">{children}</div>

      {footer && (
        <div className="px-5 py-3.5 sm:px-6 bg-neutral-50/60 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
          {footer}
        </div>
      )}
    </section>
  )
}

interface SettingSwitchRowProps {
  id: string
  title: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  badge?: string
  disabled?: boolean
}

export function SettingSwitchRow({
  id,
  title,
  description,
  checked,
  onCheckedChange,
  badge,
  disabled = false,
}: SettingSwitchRowProps) {
  return (
    <div className="px-5 py-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-neutral-50/40 transition-colors duration-150">
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <label
            htmlFor={id}
            className="type-small-body font-medium text-foreground tracking-tight cursor-pointer"
          >
            {title}
          </label>
          {badge && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-neutral-600 border border-neutral-200/70">
              {badge}
            </span>
          )}
        </div>
        <p className="type-small-body-14 text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
      />
    </div>
  )
}

interface SegmentedSelectorProps<T extends string> {
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
}

export function SegmentedSelector<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SegmentedSelectorProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex flex-wrap gap-1.5 bg-[#f5f3f0] p-1 rounded-xl border border-black/[0.04]"
    >
      {options.map((option) => {
        const isActive = value === option
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium border transition-colors duration-150 cursor-pointer active:scale-[0.97]',
              isActive
                ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                : 'border-transparent text-neutral-600 hover:text-neutral-950 hover:bg-white/60'
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
}

interface MemberAvatarProps {
  avatarUrl: string | null
  alt: string
  initials: string
  size?: 'md' | 'lg'
}

export function MemberAvatar({
  avatarUrl,
  alt,
  initials,
  size = 'md',
}: MemberAvatarProps) {
  const isLarge = size === 'lg'
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    setLoadError(false)
  }, [avatarUrl])

  const showImage = Boolean(avatarUrl) && !loadError

  return (
    <div className={cn('relative shrink-0', isLarge ? 'size-16' : 'size-10')}>
      <div
        className={cn(
          'relative size-full rounded-full overflow-hidden flex items-center justify-center',
          showImage ? 'bg-transparent' : 'bg-neutral-950 text-white'
        )}
      >
        {showImage ? (
          <Image
            src={avatarUrl!}
            alt={alt}
            fill
            sizes={isLarge ? '64px' : '40px'}
            referrerPolicy="no-referrer"
            onError={() => setLoadError(true)}
            className="object-cover"
          />
        ) : (
          <span className={cn('font-medium', isLarge ? 'text-xl' : 'text-sm')}>
            <TextMorph>{initials}</TextMorph>
          </span>
        )}
      </div>

      <span
        aria-label="Verified account"
        className={cn(
          'absolute flex items-center justify-center rounded-full bg-background',
          isLarge ? 'right-0.5 bottom-0.5 size-4' : 'right-0 bottom-0 size-3.5'
        )}
      >
        <HugeiconsIcon
          icon={CheckmarkBadge01Icon}
          className="size-full fill-blue-500 text-white [&_path:first-child]:stroke-blue-500 [&_path:last-child]:fill-none [&_path:last-child]:stroke-white"
        />
      </span>
    </div>
  )
}


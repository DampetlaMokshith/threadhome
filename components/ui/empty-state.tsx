import type { ReactNode } from 'react'
import Link from 'next/link'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateAction {
  label: ReactNode
  href?: string
  onClick?: () => void
  icon?: IconSvgElement
}

interface EmptyStateProps {
  icon?: IconSvgElement
  titlePrimary: string
  titleMuted?: string
  description?: string
  action?: EmptyStateAction
  secondaryAction?: EmptyStateAction
  className?: string
}

function ActionButton({
  item,
  variant,
}: {
  item: EmptyStateAction
  variant: 'primary' | 'secondary'
}) {
  const classes =
    variant === 'primary'
      ? 'rounded-[10px] bg-[#27272a] text-white hover:bg-[#3f3f46] px-6 h-10 font-medium cursor-pointer transition-all active:scale-[0.98]'
      : 'rounded-[10px] bg-neutral-100 text-foreground hover:bg-neutral-200 border-0 px-5 h-10 font-medium cursor-pointer transition-all active:scale-[0.98]'

  const content = (
    <>
      {item.icon && <HugeiconsIcon icon={item.icon} className="mr-2 h-4 w-4" />}
      {item.label}
    </>
  )

  if (item.href) {
    return (
      <Button asChild className={classes}>
        <Link href={item.href}>{content}</Link>
      </Button>
    )
  }

  return (
    <Button type="button" onClick={item.onClick} className={classes}>
      {content}
    </Button>
  )
}

export function EmptyState({
  icon,
  titlePrimary,
  titleMuted,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'py-14 sm:py-20 px-4 text-center flex flex-col items-center justify-center',
        className
      )}
    >
      {icon && (
        <div className="mb-5">
          <HugeiconsIcon
            icon={icon}
            className="mx-auto h-12 w-12 sm:h-14 sm:w-14 text-[#75736e]/60 stroke-[1.5]"
          />
        </div>
      )}
      <h2 className="type-title font-medium tracking-tight text-foreground mb-2">
        {titlePrimary}
        {titleMuted && (
          <>
            {' '}
            <span className="text-[#75736e]">{titleMuted}</span>
          </>
        )}
      </h2>
      {description && (
        <p className="type-body text-[#75736e] max-w-sm mx-auto mb-7">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {action && <ActionButton item={action} variant="primary" />}
          {secondaryAction && (
            <ActionButton item={secondaryAction} variant="secondary" />
          )}
        </div>
      )}
    </div>
  )
}

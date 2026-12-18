'use client'

import Link from 'next/link'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { sound } from '@/lib/sound'

interface BackButtonLinkProps {
  href: string
  label: string
  buttonClassName?: string
  iconClassName?: string
}

export function BackButtonLink({
  href,
  label,
  buttonClassName,
  iconClassName,
}: BackButtonLinkProps) {
  return (
    <Link href={href} onClick={() => sound.back()}>
      <Button variant="ghost" className={cn('group', buttonClassName)}>
        <HugeiconsIcon
          icon={ArrowLeft01Icon}
          className={cn(
            'mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1',
            iconClassName
          )}
        />
        {label}
      </Button>
    </Link>
  )
}

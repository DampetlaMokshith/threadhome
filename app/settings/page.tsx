import type { Metadata } from 'next'
import { SettingsClient } from '@/components/settings/settings-client'
import { buildPageMetadata } from '@/lib/seo'

export const metadata: Metadata = buildPageMetadata({
  title: 'Account Settings',
  description:
    'Manage your ThreadHome profile, white-glove delivery access, room specs, payment methods, warranties, and security preferences.',
  canonical: '/settings',
  noIndex: true,
})

export default function SettingsPage() {
  return <SettingsClient />
}

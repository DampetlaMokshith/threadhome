import type { Metadata } from 'next'
import { SettingsClient } from '@/components/settings/settings-client'

export const metadata: Metadata = {
  title: 'Settings',
  description:
    'Manage your ThreadHome profile, white-glove delivery access, room specs, payment methods, warranties, and security preferences.',
  alternates: {
    canonical: '/settings',
  },
}

export default function SettingsPage() {
  return <SettingsClient />
}

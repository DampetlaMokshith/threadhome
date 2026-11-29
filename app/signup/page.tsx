import type { Metadata } from 'next'
import { SignupForm } from '@/components/auth/signup-form'
import { normalizeAuthNextPath } from '@/lib/auth-redirect'

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create your ThreadHome account to save wishlisted appliances and track orders.',
  robots: {
    index: false,
    follow: true,
  },
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const params = await searchParams
  const initialNext = normalizeAuthNextPath(params?.next)

  return <SignupForm initialNext={initialNext} />
}

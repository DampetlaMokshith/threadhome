import type { Metadata } from 'next'
import { LoginForm } from '@/components/auth/login-form'
import { normalizeAuthNextPath } from '@/lib/auth-redirect'

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your ThreadHome account to manage your wishlist, cart, and appliance orders.',
  robots: {
    index: false,
    follow: true,
  },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string }>
}) {
  const params = await searchParams
  const initialNext = normalizeAuthNextPath(params?.next)
  const isRecoveryMode = params?.reset === '1'

  return <LoginForm initialNext={initialNext} isRecoveryMode={isRecoveryMode} />
}

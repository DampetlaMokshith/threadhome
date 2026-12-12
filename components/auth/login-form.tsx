'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons'
import { toast } from 'sonner'
import { TextMorph } from '@/components/ui/text-morph'
import { createClient } from '@/lib/supabase/client'
import { buildAuthHref, normalizeAuthNextPath } from '@/lib/auth-redirect'
import {
  AuthLegalNotice,
  AuthSplitShell,
  GoogleMarkIcon,
} from '@/components/auth/auth-split-shell'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface LoginFormProps {
  initialNext?: string
  isRecoveryMode?: boolean
  initialError?: string
}

export function LoginForm({
  initialNext = '/',
  isRecoveryMode = false,
  initialError = '',
}: LoginFormProps) {
  const router = useRouter()
  const safeNext = normalizeAuthNextPath(initialNext)
  const signUpHref = buildAuthHref('/signup', safeNext)

  const [supabase] = useState(() => createClient())
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(initialError)
  const [infoMessage, setInfoMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isRecoveryMode) return
    let active = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active && session?.user) {
        router.replace(safeNext)
      }
    })

    return () => {
      active = false
    }
  }, [isRecoveryMode, router, safeNext, supabase])

  const handleGoogleSignIn = async () => {
    setError('')
    setInfoMessage('')
    setLoading(true)

    try {
      const redirectUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
          scopes: 'email profile https://www.googleapis.com/auth/userinfo.profile',
        },
      })

      if (oauthError) {
        setError(oauthError.message)
        toast.error('Google sign in failed', { description: oauthError.message })
        setLoading(false)
      }
    } catch {
      const message = 'Unable to start Google sign in. Please try again.'
      setError(message)
      toast.error('Sign in failed', { description: message })
      setLoading(false)
    }
  }

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfoMessage('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('Please enter both email and password.')
      return
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    setLoading(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })

      if (signInError) {
        setError(signInError.message)
        toast.error('Sign in failed', { description: signInError.message })
        return
      }

      toast.success('Welcome back!', {
        description: 'You are now signed in to ThreadHome.',
      })
      router.push(safeNext)
      router.refresh()
    } catch {
      const message = 'An error occurred. Please try again.'
      setError(message)
      toast.error('Sign in failed', { description: message })
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    setError('')
    setInfoMessage('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError('Enter your email address above first to reset your password.')
      document.getElementById('login-email')?.focus()
      return
    }

    setLoading(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent('/login?reset=1')}`,
      })

      if (resetError) {
        setError(resetError.message)
        toast.error('Reset failed', { description: resetError.message })
        return
      }

      const msg = `Password reset instructions sent to ${trimmedEmail}.`
      setInfoMessage(msg)
      toast.success('Check your email', { description: msg })
    } catch {
      setError('Unable to send password reset email right now.')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (updateError) {
        setError(updateError.message)
        toast.error('Password update failed', { description: updateError.message })
        return
      }

      toast.success('Password updated!', {
        description: 'You are signed in with your new password.',
      })
      router.push('/')
      router.refresh()
    } catch {
      setError('Unable to update password. Please request a new reset link.')
    } finally {
      setLoading(false)
    }
  }

  if (isRecoveryMode) {
    return (
      <AuthSplitShell topLinkLabel="Sign up" topLinkHref={signUpHref}>
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-neutral-950">
            Set new password
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            Choose a strong password for your ThreadHome account.
          </p>

          <form onSubmit={handleUpdatePassword} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-sm font-medium text-neutral-900 mb-1.5">
                New Password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={loading}
                  className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 pr-10 text-base sm:text-sm text-neutral-950 placeholder:text-neutral-400 shadow-2xs focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
                >
                  <HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} size={16} />
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-10 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <TextMorph>{loading ? 'Updating...' : 'Update password'}</TextMorph>
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-neutral-500">
            Back to{' '}
            <Link href="/login" className="font-medium text-neutral-950 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </AuthSplitShell>
    )
  }

  return (
    <AuthSplitShell topLinkLabel="Sign up" topLinkHref={signUpHref}>
      <div>
        <h1 className="text-2xl font-medium tracking-tight text-neutral-950">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-neutral-500">
          Enter your credentials to access your account
        </p>

        {/* OAuth Provider Action */}
        <div className="mt-6">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="h-10 w-full rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-sm font-medium text-neutral-900 shadow-2xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <GoogleMarkIcon />
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Hairline Divider */}
        <div className="my-5 flex items-center" aria-hidden="true">
          <div className="flex-1 border-t border-neutral-200" />
          <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            OR CONTINUE WITH
          </span>
          <div className="flex-1 border-t border-neutral-200" />
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleEmailSignIn} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-neutral-900 mb-1.5">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              disabled={loading}
              className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-base sm:text-sm text-neutral-950 placeholder:text-neutral-400 shadow-2xs focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-50"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-neutral-900">
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={loading}
                className="text-xs font-medium text-neutral-500 hover:text-neutral-950 transition-colors cursor-pointer disabled:opacity-50"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
                disabled={loading}
                className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 pr-10 text-base sm:text-sm text-neutral-950 placeholder:text-neutral-400 shadow-2xs focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 cursor-pointer"
              >
                <HugeiconsIcon icon={showPassword ? ViewOffIcon : ViewIcon} size={16} />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          {infoMessage && (
            <p role="status" className="text-xs font-medium text-emerald-700">
              {infoMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-1 h-10 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <TextMorph>{loading ? 'Signing in...' : 'Sign in'}</TextMorph>
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-neutral-500">
          No account?{' '}
          <Link href={signUpHref} className="font-medium text-neutral-950 hover:underline">
            Sign up
          </Link>
        </p>

        <AuthLegalNotice mode="signin" />
      </div>
    </AuthSplitShell>
  )
}

'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { HugeiconsIcon } from '@hugeicons/react'
import { CheckmarkCircle01Icon, ViewIcon, ViewOffIcon } from '@hugeicons/core-free-icons'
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

interface SignupFormProps {
  initialNext?: string
}

export function SignupForm({ initialNext = '/' }: SignupFormProps) {
  const router = useRouter()
  const safeNext = normalizeAuthNextPath(initialNext)
  const loginHref = buildAuthHref('/login', safeNext)

  const [supabase] = useState(() => createClient())
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fullNameError, setFullNameError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [verificationSent, setVerificationSent] = useState(false)

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active && session?.user) {
        router.replace(safeNext)
      }
    })

    return () => {
      active = false
    }
  }, [router, safeNext, supabase])

  const handleGoogleSignUp = async () => {
    setFormError('')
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
        setFormError(oauthError.message)
        toast.error('Google sign up failed', { description: oauthError.message })
        setLoading(false)
      }
    } catch {
      const message = 'Unable to start Google sign up. Please try again.'
      setFormError(message)
      toast.error('Sign up failed', { description: message })
      setLoading(false)
    }
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()
    let valid = true

    if (!trimmedName) {
      setFullNameError('Please enter your full name.')
      valid = false
    } else {
      setFullNameError('')
    }

    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.')
      valid = false
    } else {
      setEmailError('')
    }

    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters.')
      valid = false
    } else {
      setPasswordError('')
    }

    if (!valid) return

    const [firstName, ...restParts] = trimmedName.split(/\s+/)
    const lastName = restParts.join(' ')

    setLoading(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
          data: {
            first_name: firstName,
            last_name: lastName,
            full_name: trimmedName,
          },
        },
      })

      if (signUpError) {
        setFormError(signUpError.message)
        toast.error('Sign up failed', { description: signUpError.message })
        return
      }

      if (data.session) {
        toast.success('Account created!', {
          description: 'Welcome to ThreadHome.',
        })
        router.push(safeNext)
        router.refresh()
        return
      }

      setVerificationSent(true)
      toast.info('Verify your email', {
        description: `We sent a confirmation link to ${trimmedEmail}.`,
        duration: 6000,
      })
    } catch {
      const message = 'An error occurred. Please try again.'
      setFormError(message)
      toast.error('Sign up failed', { description: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthSplitShell topLinkLabel="Sign in" topLinkHref={loginHref}>
      {verificationSent ? (
        <div className="space-y-4">
          <div className="inline-flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <HugeiconsIcon icon={CheckmarkCircle01Icon} size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-neutral-950">
              Check your email
            </h1>
            <p className="mt-1.5 text-sm text-neutral-600 leading-relaxed">
              We sent a verification link to <span className="font-medium text-neutral-950">{email.trim()}</span>. Confirm your email to activate your ThreadHome account.
            </p>
          </div>
          <Link
            href={loginHref}
            className="mt-2 h-10 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium flex items-center justify-center transition-colors"
          >
            Continue to Sign in
          </Link>
        </div>
      ) : (
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-neutral-950">
            Create account
          </h1>
          <p className="mt-1.5 text-sm text-neutral-500">
            Enter your details to get started
          </p>

          {/* OAuth Provider Action */}
          <div className="mt-5">
            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={loading}
              className="h-10 w-full rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 text-sm font-medium text-neutral-900 shadow-2xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <GoogleMarkIcon />
              <span>Continue with Google</span>
            </button>
          </div>

          {/* Hairline Divider */}
          <div className="my-4 flex items-center" aria-hidden="true">
            <div className="flex-1 border-t border-neutral-200" />
            <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              OR CONTINUE WITH
            </span>
            <div className="flex-1 border-t border-neutral-200" />
          </div>

          {/* Registration Form */}
          <form onSubmit={handleCreateAccount} noValidate className="space-y-3">
            <div>
              <label htmlFor="signup-fullname" className="block text-sm font-medium text-neutral-900 mb-1">
                Full Name
              </label>
              <input
                id="signup-fullname"
                type="text"
                autoComplete="name"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value)
                  if (fullNameError) setFullNameError('')
                }}
                disabled={loading}
                aria-invalid={!!fullNameError}
                className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-base sm:text-sm text-neutral-950 placeholder:text-neutral-400 shadow-2xs focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-50"
              />
              {fullNameError && (
                <p className="mt-1 text-xs font-medium text-red-600">{fullNameError}</p>
              )}
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-sm font-medium text-neutral-900 mb-1">
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (emailError) setEmailError('')
                }}
                disabled={loading}
                aria-invalid={!!emailError}
                className="h-10 w-full rounded-lg border border-neutral-200 bg-white px-3 text-base sm:text-sm text-neutral-950 placeholder:text-neutral-400 shadow-2xs focus:border-neutral-900 focus:outline-none focus:ring-2 focus:ring-neutral-900/10 disabled:opacity-50"
              />
              {emailError && (
                <p className="mt-1 text-xs font-medium text-red-600">{emailError}</p>
              )}
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-sm font-medium text-neutral-900 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (passwordError) setPasswordError('')
                  }}
                  disabled={loading}
                  aria-invalid={!!passwordError}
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
              {passwordError && (
                <p className="mt-1 text-xs font-medium text-red-600">{passwordError}</p>
              )}
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-10 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <TextMorph>{loading ? 'Creating account...' : 'Create account'}</TextMorph>
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-neutral-500">
            Already have an account?{' '}
            <Link href={loginHref} className="font-medium text-neutral-950 hover:underline">
              Sign in
            </Link>
          </p>

          <AuthLegalNotice mode="signup" />
        </div>
      )}
    </AuthSplitShell>
  )
}

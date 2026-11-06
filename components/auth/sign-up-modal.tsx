"use client"

import Image from "next/image"
import { HugeiconsIcon } from "@hugeicons/react"
import { Sun01Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons"
import { SmoothInput } from "@/components/ui/skiper-ui/skiper106"
import { useState } from "react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface SignUpModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSwitchToSignIn?: () => void
}

export function SignUpModal({ open, onOpenChange, onSwitchToSignIn }: SignUpModalProps) {
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [firstNameError, setFirstNameError] = useState("")
  const [lastNameError, setLastNameError] = useState("")
  const [emailError, setEmailError] = useState("")
  const [passwordError, setPasswordError] = useState("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const supabase = createClient()

  const validateEmail = (value: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  }

  const validatePassword = (value: string) => {
    return value.length >= 8
  }

  const handleGoogleSignUp = async () => {
    setLoading(true)
    try {
      // Get current path to redirect back after auth
      const currentPath = window.location.pathname + window.location.search
      const redirectUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(currentPath)}`
      
      const { error } = await supabase.auth.signInWithOAuth({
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

      if (error) {
        setEmailError(error.message)
        setLoading(false)
      }
    } catch {
      setEmailError("An error occurred. Please try again.")
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    let valid = true

    if (!firstName.trim()) {
      setFirstNameError("Please enter your first name.")
      valid = false
    } else {
      setFirstNameError("")
    }

    if (!lastName.trim()) {
      setLastNameError("Please enter your last name.")
      valid = false
    } else {
      setLastNameError("")
    }

    if (!validateEmail(email)) {
      setEmailError("Please enter a valid email address.")
      valid = false
    } else {
      setEmailError("")
    }

    if (!validatePassword(password)) {
      setPasswordError("Password must be at least 8 characters.")
      valid = false
    } else {
      setPasswordError("")
    }

    if (!valid) return

    setLoading(true)

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
          data: {
            first_name: firstName,
            last_name: lastName,
            full_name: `${firstName} ${lastName}`,
          },
        },
      })

      if (error) {
        setEmailError(error.message)
        toast.error("Sign up failed", {
          description: error.message,
        })
      } else {
        toast.info("Waiting for your verification! 📧", {
          description: "Please verify your email to complete account creation. Check your inbox!",
          duration: 6000,
        })
        setSuccess(true)
        setTimeout(() => {
          onOpenChange(false)
          setSuccess(false)
          setFirstName("")
          setLastName("")
          setEmail("")
          setPassword("")
        }, 3000)
      }
    } catch {
      const errorMsg = "An error occurred. Please try again."
      setEmailError(errorMsg)
      toast.error("Sign up failed", {
        description: errorMsg,
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 overflow-hidden border-0 font-switzer">
        <div className="flex flex-col md:flex-row w-full shadow-[0_10px_50px_0_rgba(0,0,0,0.1)]">
          {/* Left Side - Branding */}
          <div className="bg-black text-white p-8 md:w-1/2 relative overflow-hidden flex flex-col justify-start pt-12">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute bottom-0 left-0 w-60 h-60 bg-orange-500 blur-3xl"></div>
              <div className="absolute top-0 right-0 w-40 h-40 bg-white  blur-3xl"></div>
            </div>
            <h1 className="text-2xl md:text-3xl font-medium leading-tight z-10 tracking-tight relative">
              Welcome to ThreadHome
              <br />
              <span className="text-orange-500">Start your journey</span>
            </h1>
          </div>

          {/* Right Side - Form */}
          <div className="p-8 md:w-1/2 flex flex-col bg-white">
            <div className="flex flex-col items-left mb-6">
              <div className="text-orange-500 mb-4">
                <HugeiconsIcon icon={Sun01Icon} className="h-10 w-10" />
              </div>
              <DialogHeader className="text-left">
                <DialogTitle className="text-3xl font-medium mb-2 tracking-tight text-black">
                  Get Started
                </DialogTitle>
                <DialogDescription className="text-left opacity-80">
                  Welcome to ThreadHome — Let&apos;s get started
                </DialogDescription>
              </DialogHeader>
            </div>

            {success ? (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="text-green-500 mb-4">
                  <svg
                    className="w-16 h-16"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <p className="text-black font-medium">Account created successfully!</p>
                <p className="text-gray-600 text-sm mt-2">Please check your email to verify your account.</p>
              </div>
            ) : (
              <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="firstName" className="block text-sm mb-2 text-black">
                      First name
                    </label>
                    <SmoothInput
                      type="text"
                      id="firstName"
                      placeholder="John"
                      fontSize={14}
                      caretClassName="bg-black"
                      wrapperClassName={`w-full h-10 border rounded-[10px] px-3 flex items-center transition-colors shadow-2xs ${
                        firstNameError ? "border-red-500" : "border-gray-300 focus-within:border-black"
                      }`}
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      disabled={loading}
                      aria-invalid={!!firstNameError}
                      aria-describedby="firstName-error"
                    />
                    {firstNameError && (
                      <p id="firstName-error" className="text-red-500 text-xs mt-1">
                        {firstNameError}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="lastName" className="block text-sm mb-2 text-black">
                      Last name
                    </label>
                    <SmoothInput
                      type="text"
                      id="lastName"
                      placeholder="Doe"
                      fontSize={14}
                      caretClassName="bg-black"
                      wrapperClassName={`w-full h-10 border rounded-[10px] px-3 flex items-center transition-colors shadow-2xs ${
                        lastNameError ? "border-red-500" : "border-gray-300 focus-within:border-black"
                      }`}
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      disabled={loading}
                      aria-invalid={!!lastNameError}
                      aria-describedby="lastName-error"
                    />
                    {lastNameError && (
                      <p id="lastName-error" className="text-red-500 text-xs mt-1">
                        {lastNameError}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm mb-2 text-black">
                    Your email
                  </label>
                  <SmoothInput
                    type="email"
                    id="email"
                    placeholder="hi@threadhome.com"
                    fontSize={14}
                    caretClassName="bg-black"
                    wrapperClassName={`w-full h-10 border rounded-[10px] px-3 flex items-center transition-colors shadow-2xs ${
                      emailError ? "border-red-500" : "border-gray-300 focus-within:border-black"
                    }`}
                    className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    aria-invalid={!!emailError}
                    aria-describedby="email-error"
                  />
                  {emailError && (
                    <p id="email-error" className="text-red-500 text-xs mt-1">
                      {emailError}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm mb-2 text-black">
                    Create new password
                  </label>
                  <div className="relative">
                    <SmoothInput
                      type={showPassword ? "text" : "password"}
                      id="password"
                      fontSize={14}
                      caretClassName="bg-black"
                      wrapperClassName={`w-full h-10 border rounded-[10px] px-3 pr-10 flex items-center transition-colors shadow-2xs ${
                        passwordError ? "border-red-500" : "border-gray-300 focus-within:border-black"
                      }`}
                      className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={loading}
                      aria-invalid={!!passwordError}
                      aria-describedby="password-error"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      tabIndex={-1}
                    >
                      {showPassword ? <HugeiconsIcon icon={ViewOffIcon} size={16} /> : <HugeiconsIcon icon={ViewIcon} size={16} />}
                    </button>
                  </div>
                  {passwordError && (
                    <p id="password-error" className="text-red-500 text-xs mt-1">
                      {passwordError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-[10px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Creating account..." : "Create a new account"}
                </button>

                <div className="relative my-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-300" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-gray-500">Or continue with</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 border border-gray-300 bg-white hover:bg-gray-50 text-black font-medium py-2 px-4 rounded-[10px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Image
                    src="https://www.svgrepo.com/show/475656/google-color.svg"
                    alt="Google"
                    width={20}
                    height={20}
                    className="w-5 h-5"
                  />
                  Google
                </button>

                <div className="text-center text-gray-600 text-sm">
                  Already have account?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenChange(false)
                      onSwitchToSignIn?.()
                    }}
                    className="text-black font-medium underline"
                  >
                    Login
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

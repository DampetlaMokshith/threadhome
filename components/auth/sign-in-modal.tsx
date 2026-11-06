"use client"

import * as React from "react"
import { useState } from "react"
import Image from "next/image"
import { HugeiconsIcon } from "@hugeicons/react"
import { Login01Icon, LockIcon, Mail01Icon } from "@hugeicons/core-free-icons"
import { SmoothInput } from "@/components/ui/skiper-ui/skiper106"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface SignInModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSwitchToSignUp?: () => void
}

export function SignInModal({ open, onOpenChange, onSwitchToSignUp }: SignInModalProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  }

  const handleEmailSignIn = async () => {
    if (!email || !password) {
      setError("Please enter both email and password.")
      return
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address.")
      return
    }
    
    setError("")
    setLoading(true)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setError(error.message)
        toast.error("Sign in failed", {
          description: error.message,
        })
      } else {
        toast.success("Welcome back! Let's shop! 🛍️", {
          description: "We're excited to have you back at ThreadHome",
        })
        onOpenChange(false)
        setEmail("")
        setPassword("")
        // Just refresh the current page without redirecting
        setTimeout(() => window.location.reload(), 500)
      }
    } catch {
      const errorMsg = "An error occurred. Please try again."
      setError(errorMsg)
      toast.error("Sign in failed", {
        description: errorMsg,
      })
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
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
        setError(error.message)
        setLoading(false)
      }
    } catch {
      setError("An error occurred. Please try again.")
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 font-switzer">
        <div className="w-full bg-gradient-to-b from-sky-50/50 to-white shadow-[0_10px_50px_0_rgba(0,0,0,0.1)] p-8 flex flex-col items-center border border-blue-100">
          <div className="flex items-center justify-center w-14 h-14 bg-white mb-6 shadow-lg rounded-2xl border border-gray-100">
            <HugeiconsIcon icon={Login01Icon} className="w-7 h-7 text-black" />
          </div>
          
          <DialogHeader className="text-center mb-6">
            <DialogTitle className="text-2xl font-medium mb-2 text-center">
              Sign in with email
            </DialogTitle>
            <DialogDescription className="text-black text-center">
              Welcome back! Sign in to your account
            </DialogDescription>
          </DialogHeader>

          <div className="w-full flex flex-col gap-3 mb-2">
            <div className="relative flex items-center w-full h-10 border border-gray-200 focus-within:border-black rounded-[10px] px-3 bg-gray-50 transition-colors">
              <HugeiconsIcon icon={Mail01Icon} className="w-4 h-4 text-gray-400 mr-2.5 shrink-0" />
              <SmoothInput
                placeholder="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                fontSize={14}
                caretClassName="bg-black"
                wrapperClassName="w-full bg-transparent p-0 max-w-none border-0"
                className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
              />
            </div>
            <div className="relative flex items-center w-full h-10 border border-gray-200 focus-within:border-black rounded-[10px] px-3 bg-gray-50 transition-colors">
              <HugeiconsIcon icon={LockIcon} className="w-4 h-4 text-gray-400 mr-2.5 shrink-0" />
              <SmoothInput
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleEmailSignIn()}
                disabled={loading}
                fontSize={14}
                caretClassName="bg-black"
                wrapperClassName="w-full bg-transparent p-0 max-w-none border-0"
                className="w-full bg-transparent text-sm font-normal text-black placeholder:text-neutral-400 outline-none"
              />
            </div>
            {error && (
              <div className="text-sm text-red-500 text-left">{error}</div>
            )}
          </div>

          <button
            onClick={handleEmailSignIn}
            disabled={loading}
            className="w-full bg-gradient-to-b from-gray-700 to-gray-900 text-white font-medium py-2 rounded-[10px] shadow hover:brightness-105 cursor-pointer transition mb-4 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Signing in..." : "Get Started"}
          </button>

          <div className="flex items-center w-full my-2">
            <div className="flex-grow border-t border-dashed border-gray-200"></div>
            <span className="mx-2 text-xs text-gray-400">Or sign in with</span>
            <div className="flex-grow border-t border-dashed border-gray-200"></div>
          </div>

          <button 
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="flex items-center justify-center gap-2 w-full py-2 px-4 border bg-white hover:bg-gray-100 transition rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Image
              src="https://www.svgrepo.com/show/475656/google-color.svg"
              alt="Google"
              width={20}
              height={20}
              className="w-5 h-5"
            />
            <span className="text-sm font-medium text-gray-700">Continue with Google</span>
          </button>

          <div className="mt-4 text-center">
            <button 
              onClick={() => {
                onOpenChange(false)
                onSwitchToSignUp?.()
              }}
              className="text-sm text-gray-600 hover:text-black transition"
            >
              Don&apos;t have an account?{" "}
              <span className="font-medium underline">Create one</span>
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

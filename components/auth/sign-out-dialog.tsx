"use client"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import HoldButton from "@/components/HoldButton"
import { HugeiconsIcon } from "@hugeicons/react"
import { Logout01Icon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

interface SignOutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function SignOutDialog({ open, onOpenChange, onConfirm }: SignOutDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader className="items-start text-left">
          <AlertDialogTitle className="text-left font-medium tracking-tight text-neutral-900">
            Are you sure you want to sign out?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-left text-sm text-neutral-500">
            You will be logged out of your account and redirected to the homepage.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="grid grid-cols-2 gap-3 mt-4 w-full">
          <AlertDialogCancel
            onClick={() => onOpenChange(false)}
            className="w-full cursor-pointer rounded-[14px] border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-800 font-medium h-11 text-[15px] transition-colors"
          >
            Close
          </AlertDialogCancel>
          <HoldButton
            doneLabel="Signed out"
            backgroundColor="#27272a"
            fillColor="#ef4444"
            textColor="#f5f5f5"
            fillTextColor="#ffffff"
            size="md"
            radius={14}
            fillDirection="right"
            holdTime={2000}
            releaseTime={200}
            pressScale={0.97}
            wave
            waveAmplitude={6}
            glow
            resetAfter={1200}
            icon={<HugeiconsIcon icon={Logout01Icon} className="h-4 w-4" />}
            doneIcon={<HugeiconsIcon icon={Logout01Icon} className="h-4 w-4" />}
            onHold={() => {
              setTimeout(() => {
                onConfirm()
                onOpenChange(false)
              }, 350)
            }}
            onTap={() => {
              toast.info("Press and hold to sign out")
            }}
            className="w-full"
          >
            Hold to sign out
          </HoldButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/**
 * Minimal, tactile Web Audio API UI sound engine (inspired by React Bits Sound Lab).
 * Zero external audio assets, lazy-initialized on user gesture, softly gain-shaped,
 * and rate-limited so rapid interactions never clip.
 */

import { playSound, preloadSound } from '@/components/sounds/react-bits-sound'
import glimmer from '@/components/sounds/glimmer'
import heart from '@/components/sounds/heart'
import hint from '@/components/sounds/hint'
import pulse from '@/components/sounds/pulse'
import swish from '@/components/sounds/swish'

let audioCtx: AudioContext | null = null
let lastPlayedAt = 0

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null

  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => { })
  }
  return audioCtx
}

function canPlay(minGapMs = 28): boolean {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  if (now - lastPlayedAt < minGapMs) return false
  lastPlayedAt = now
  return true
}

function playTone({
  fromFreq,
  toFreq,
  durationMs,
  gain = 0.045,
  type = 'sine',
  delayMs = 0,
}: {
  fromFreq: number
  toFreq: number
  durationMs: number
  gain?: number
  type?: OscillatorType
  delayMs?: number
}) {
  try {
    const ctx = getAudioContext()
    if (!ctx) return

    const start = ctx.currentTime + delayMs / 1000
    const end = start + durationMs / 1000

    const osc = ctx.createOscillator()
    const amp = ctx.createGain()

    osc.type = type
    osc.frequency.setValueAtTime(fromFreq, start)
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), end)

    amp.gain.setValueAtTime(0.0001, start)
    amp.gain.linearRampToValueAtTime(gain, start + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.0001, end)

    osc.connect(amp)
    amp.connect(ctx.destination)

    osc.start(start)
    osc.stop(end + 0.01)
  } catch {
    // Ignore audio errors on restricted browsers
  }
}

export const sound = {
  /** Soft tactile tap for buttons, copy, and suggestion chips */
  tap() {
    if (!canPlay(30)) return
    playTone({ fromFreq: 640, toFreq: 320, durationMs: 26, gain: 0.038, type: 'sine' })
  },

  /** Crisp micro-tick for quantity steppers */
  tick() {
    if (!canPlay(22)) return
    playTone({ fromFreq: 1080, toFreq: 560, durationMs: 18, gain: 0.032, type: 'triangle' })
  },

  /** Directional pitch sweep for switches and BellToggle */
  toggle(on: boolean) {
    if (!canPlay(35)) return
    if (on) {
      playTone({ fromFreq: 460, toFreq: 680, durationMs: 44, gain: 0.042, type: 'sine' })
    } else {
      playTone({ fromFreq: 540, toFreq: 360, durationMs: 42, gain: 0.036, type: 'sine' })
    }
  },

  /** Light airy pop for wishlist hearts & cart add */
  pop() {
    if (!canPlay(40)) return
    playTone({ fromFreq: 420, toFreq: 820, durationMs: 52, gain: 0.045, type: 'sine' })
  },

  /** Gentle two-note chime for completed swipe/hold/submit actions */
  success() {
    if (!canPlay(80)) return
    playTone({ fromFreq: 523.25, toFreq: 523.25, durationMs: 75, gain: 0.04, type: 'sine' })
    playTone({
      fromFreq: 659.25,
      toFreq: 659.25,
      durationMs: 115,
      gain: 0.045,
      type: 'sine',
      delayMs: 58,
    })
  },

  /** Subtle muted low thud for validation/error states */
  error() {
    if (!canPlay(80)) return
    playTone({ fromFreq: 190, toFreq: 115, durationMs: 70, gain: 0.045, type: 'triangle' })
  },

  /** Warm up React Bits audio buffers on user interaction */
  preload() {
    preloadSound(hint, { volume: -5 })
    preloadSound(swish, { volume: -10, length: 0.7 })
    preloadSound(pulse, { volume: -5 })
    preloadSound(glimmer, { volume: -6, length: 0.75 })
    preloadSound(heart, { volume: -5 })
  },

  /** Crisp glassy pop when opening the search dialog */
  searchOpen() {
    if (!canPlay(40)) return
    playTone({ fromFreq: 380, toFreq: 680, durationMs: 32, gain: 0.032, type: 'sine' })
  },

  /** Warm breathing pulse when Hob AI persona dialog opens (React Bits Pulse) */
  hobOpen() {
    if (!canPlay(150)) return
    playSound(pulse, { volume: -5 }).catch(() => { })
  },

  /** Pitch-scaled sparkle for rating stars 1–5 (React Bits Delight: Glimmer) */
  star(rating: number) {
    if (!canPlay(35)) return
    const pitch = (Math.min(5, Math.max(1, rating)) - 3) * 2
    playSound(glimmer, { pitch, length: 0.75, volume: -6 }).catch(() => { })
  },

  /** Sweet two-beat chime for wishlist hearts (React Bits Delight: Heart) */
  wishlist() {
    if (!canPlay(50)) return
    playSound(heart, { volume: -5 }).catch(() => { })
  },

  /** Soft downward step for back navigation buttons */
  back() {
    if (!canPlay(35)) return
    playTone({ fromFreq: 520, toFreq: 310, durationMs: 28, gain: 0.036, type: 'sine' })
  },

  /** Soft airy swish when starting a swipe gesture (React Bits Swish) */
  swipeStart() {
    if (!canPlay(80)) return
    playSound(swish, { volume: -10, length: 0.7 }).catch(() => { })
  },

  /** Rising micro-detent tick while dragging a swipe control */
  swipeStep(progress: number) {
    if (!canPlay(36)) return
    const p = Math.min(1, Math.max(0, progress))
    const freq = 480 + p * 480
    playTone({ fromFreq: freq, toFreq: freq * 0.72, durationMs: 16, gain: 0.026, type: 'triangle' })
  },

  /** Rising charge-up pulse while holding HoldButton */
  holdPulse(progress: number) {
    if (!canPlay(45)) return
    const p = Math.min(1, Math.max(0, progress))
    const freq = 340 + p * 380
    playTone({ fromFreq: freq, toFreq: freq * 1.06, durationMs: 24, gain: 0.024, type: 'sine' })
  },

  /** Smooth upward liquid ripple matching the contact form wave reveal */
  contactSuccess() {
    if (!canPlay(150)) return
    playTone({ fromFreq: 320, toFreq: 640, durationMs: 220, gain: 0.032, type: 'sine' })
    playTone({
      fromFreq: 480,
      toFreq: 960,
      durationMs: 200,
      gain: 0.018,
      type: 'sine',
      delayMs: 35,
    })
  },

  /** Mirror downward liquid ripple when resetting back to the contact form */
  contactReset() {
    if (!canPlay(150)) return
    playTone({ fromFreq: 640, toFreq: 320, durationMs: 200, gain: 0.028, type: 'sine' })
    playTone({
      fromFreq: 960,
      toFreq: 480,
      durationMs: 180,
      gain: 0.015,
      type: 'sine',
      delayMs: 25,
    })
  },

  /** Delicate bell hint when Hob AI finishes replying (React Bits Hint) */
  aiReply() {
    if (!canPlay(150)) return
    playSound(hint, { volume: -5 }).catch(() => { })
  },
}

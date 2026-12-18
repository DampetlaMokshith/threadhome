'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  SentIcon,
  Cancel01Icon,
  RefreshIcon,
  AiSparklesIcon,
  MessageMultiple01Icon,
  Tv02Icon,
  SpeakerIcon,
  PhoneShakeIcon,
  FridgeIcon,
  Wardrobe02Icon,
  Sofa01Icon,
  LaptopIcon,
  WashingMachineIcon,
} from '@hugeicons/core-free-icons'
import { AppTooltip } from '@/components/ui/tooltip'
import { Persona, type PersonaState } from '@/components/ai-elements/persona'
import { TextMorph } from '@/components/ui/text-morph'
import { ScrollArea } from '@/components/ui/scroll-area'
import { sound } from '@/lib/sound'

const HEADER_ORB_SIZE = 24
const ORB_TRANSITION = {
  x: { duration: 0.44, ease: [0.32, 0.72, 0, 1] as const, delay: 0.04 },
  y: { duration: 0.38, ease: [0.22, 1, 0.36, 1] as const, delay: 0.03 },
  scale: { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const, delay: 0.04 },
}
const ORB_HEADER_SPACER_TRANSITION = {
  duration: 0.4,
  ease: [0.22, 1, 0.36, 1] as const,
  delay: 0.04,
}

interface OrbLayout {
  assistX: number
  assistY: number
  assistSize: number
  headerX: number
  headerY: number
}

function getRelativeOffset(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0
  let y = 0
  let curr: HTMLElement | null = el
  while (curr && curr !== ancestor) {
    x += curr.offsetLeft
    y += curr.offsetTop
    curr = curr.offsetParent as HTMLElement | null
  }
  return { x, y }
}

const IDLE_APPLIANCE_ICONS = [
  Tv02Icon,
  SpeakerIcon,
  PhoneShakeIcon,
  FridgeIcon,
  Wardrobe02Icon,
  Sofa01Icon,
  LaptopIcon,
  WashingMachineIcon,
] as const

export interface ProductChatContext {
  title: string
  productImage?: string
  productUrl?: string
  price?: number
  compareAtPrice?: number | null
  brand?: string
  category?: string
  deliveryInfo?: string
  supportInfo?: string
  specifications?: Array<{ category?: string; specs: Array<{ label: string; value: string }> }>
  features?: Array<{ title: string; description: string }>
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface StoredMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  ts: number
}

interface HobChatDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: ProductChatContext
}

const MAX_STORED_MESSAGES = 16
const MAX_STORED_CONTENT_LENGTH = 2000

function getStorageKey(product?: ProductChatContext): string {
  let raw = product?.title || 'global'
  if (product?.productUrl) {
    try {
      raw = new URL(product.productUrl, 'https://threadhome.vercel.app').pathname
    } catch {
      raw = product.productUrl
    }
  }
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
  return `hob_chat_v1_${slug || 'global'}`
}

function loadStoredMessages(storageKey: string): Message[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed
      .filter(
        (item): item is StoredMessage =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as StoredMessage).id === 'string' &&
          ((item as StoredMessage).role === 'user' || (item as StoredMessage).role === 'assistant') &&
          typeof (item as StoredMessage).content === 'string' &&
          typeof (item as StoredMessage).ts === 'number'
      )
      .slice(-MAX_STORED_MESSAGES)
      .map((item) => ({
        id: item.id,
        role: item.role,
        content: item.content,
        timestamp: new Date(item.ts),
      }))
  } catch {
    return []
  }
}

function saveStoredMessages(storageKey: string, messages: Message[]) {
  if (typeof window === 'undefined') return
  try {
    const compact: StoredMessage[] = messages
      .filter((m) => m.id !== 'welcome' && m.id !== 'welcome-reset' && m.content.trim().length > 0)
      .slice(-MAX_STORED_MESSAGES)
      .map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content.slice(0, MAX_STORED_CONTENT_LENGTH),
        ts: m.timestamp.getTime(),
      }))

    if (compact.length === 0) {
      window.localStorage.removeItem(storageKey)
      return
    }
    window.localStorage.setItem(storageKey, JSON.stringify(compact))
  } catch {
    // Ignore storage quota / privacy mode errors cleanly
  }
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+?\*\*|\*[^*\n]+?\*)/g)
  return parts.map((part, partIndex) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={partIndex} className="font-semibold text-neutral-950">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={partIndex} className="italic text-neutral-700">
          {part.slice(1, -1)}
        </em>
      )
    }
    return <span key={partIndex}>{part}</span>
  })
}

function renderFormattedText(text: string, centered = false) {
  const lines = text.split('\n')
  const blocks: React.ReactNode[] = []
  let listItems: React.ReactNode[] = []

  const flushList = (keySuffix: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul
          key={`ul-${keySuffix}`}
          className={`my-1.5 ml-4 list-disc space-y-1 pl-1 text-left ${centered ? 'inline-block max-w-full' : ''}`}
        >
          {listItems}
        </ul>
      )
      listItems = []
    }
  }

  lines.forEach((line, lineIndex) => {
    const trimmed = line.trim()
    const isBullet =
      trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')

    if (isBullet) {
      const content = trimmed.replace(/^[-*•]\s*/, '')
      listItems.push(
        <li key={`li-${lineIndex}`} className="text-[14px] leading-relaxed text-neutral-800">
          {renderInlineMarkdown(content)}
        </li>
      )
      return
    }

    flushList(lineIndex)

    if (!trimmed) {
      blocks.push(<div key={`gap-${lineIndex}`} className="h-1" />)
      return
    }

    blocks.push(
      <p key={`p-${lineIndex}`} className="my-1 text-[14px] leading-relaxed text-neutral-800">
        {renderInlineMarkdown(line)}
      </p>
    )
  })

  flushList(lines.length)
  return blocks
}

export function HobChatDialog({ open, onOpenChange, product }: HobChatDialogProps) {
  const storageKey = useMemo(() => getStorageKey(product), [product])
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [isInputFocused, setIsInputFocused] = useState(false)
  const [apiKeyMissing, setApiKeyMissing] = useState(false)
  const [viewMode, setViewMode] = useState<'assist' | 'history'>('assist')
  const [showAssistReply, setShowAssistReply] = useState(false)
  const [isOrbReady, setIsOrbReady] = useState(false)
  const [idleIconIndex, setIdleIconIndex] = useState(0)
  const [orbLayout, setOrbLayout] = useState<OrbLayout | null>(null)
  const [mobileViewport, setMobileViewport] = useState<{
    height: number
    offsetTop: number
    keyboardOpen: boolean
  } | null>(null)
  const shouldReduceMotion = useReducedMotion()
  const isUserTyping = input.length > 0
  const hasLoadedStorageRef = useRef(false)
  const historyScrollRef = useRef<HTMLDivElement>(null)
  const stageScrollRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const hobTitleRef = useRef<HTMLSpanElement>(null)
  const assistSlotRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  // Measure relative offsets of Assist center slot and Header slot inside dialogRef for seamless single-orb flight
  useEffect(() => {
    if (!open) return
    const dialogEl = dialogRef.current
    const assistEl = assistSlotRef.current
    const titleEl = hobTitleRef.current
    if (!dialogEl || !assistEl || !titleEl) return

    let rafId = 0
    const measure = () => {
      const assistSize = assistEl.offsetWidth || 96
      const assistPos = getRelativeOffset(assistEl, dialogEl)
      const titleParent = titleEl.parentElement || titleEl
      const headerStartPos = getRelativeOffset(titleParent, dialogEl)
      const headerCenterX = headerStartPos.x + HEADER_ORB_SIZE / 2
      const headerCenterY = headerStartPos.y + titleParent.offsetHeight / 2

      const nextLayout: OrbLayout = {
        assistX: assistPos.x,
        assistY: assistPos.y,
        assistSize,
        headerX: headerCenterX - assistSize / 2,
        headerY: headerCenterY - assistSize / 2,
      }

      setOrbLayout((prev) =>
        prev &&
        prev.assistX === nextLayout.assistX &&
        prev.assistY === nextLayout.assistY &&
        prev.assistSize === nextLayout.assistSize &&
        prev.headerX === nextLayout.headerX &&
        prev.headerY === nextLayout.headerY
          ? prev
          : nextLayout
      )
    }

    const scheduleMeasure = () => {
      window.cancelAnimationFrame(rafId)
      rafId = window.requestAnimationFrame(measure)
    }

    scheduleMeasure()
    const observer = new ResizeObserver(scheduleMeasure)
    observer.observe(dialogEl)
    observer.observe(assistEl)
    observer.observe(titleEl)

    return () => {
      window.cancelAnimationFrame(rafId)
      observer.disconnect()
      setOrbLayout(null)
    }
  }, [open, showAssistReply, isStreaming])

  // Hydrate persisted history lazily on first open with minimal localStorage reads
  useEffect(() => {
    if (!open || hasLoadedStorageRef.current) return
    hasLoadedStorageRef.current = true
    const stored = loadStoredMessages(storageKey)
    if (stored.length > 0) {
      setMessages(stored)
    }
  }, [open, storageKey])

  // Cycle through the 8 appliance icons one by one while composer input is empty
  useEffect(() => {
    if (!open || isUserTyping || isStreaming) return
    const timer = window.setInterval(() => {
      setIdleIconIndex((prev) => (prev + 1) % IDLE_APPLIANCE_ICONS.length)
    }, 1100)
    return () => window.clearInterval(timer)
  }, [open, isUserTyping, isStreaming])

  // Reset storage load flag if product context changes
  useEffect(() => {
    hasLoadedStorageRef.current = false
  }, [storageKey])

  // Keep active ScrollArea viewport pinned smoothly without scrolling outer page
  useEffect(() => {
    if (!open) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth'

    if (viewMode === 'history' && historyScrollRef.current) {
      const viewport = historyScrollRef.current.querySelector<HTMLElement>(
        '[data-slot="scroll-area-viewport"]'
      )
      if (viewport) {
        viewport.scrollTo({ top: viewport.scrollHeight, behavior })
      }
    } else if (stageScrollRef.current && isStreaming) {
      const viewport = stageScrollRef.current.querySelector<HTMLElement>(
        '[data-slot="scroll-area-viewport"]'
      )
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight
      }
    }
  }, [messages, isStreaming, open, viewMode])

  // Track visualViewport on mobile (<640px) so the dialog stays cleanly above the virtual keyboard
  useEffect(() => {
    if (!open || typeof window === 'undefined') {
      setMobileViewport(null)
      return
    }

    const updateViewport = () => {
      if (window.innerWidth >= 640) {
        setMobileViewport(null)
        return
      }
      const vv = window.visualViewport
      if (!vv) return
      const keyboardOpen = window.innerHeight - vv.height > 110
      setMobileViewport({
        height: vv.height,
        offsetTop: vv.offsetTop,
        keyboardOpen,
      })
    }

    updateViewport()
    const vv = window.visualViewport
    vv?.addEventListener('resize', updateViewport)
    vv?.addEventListener('scroll', updateViewport)
    window.addEventListener('resize', updateViewport)

    return () => {
      vv?.removeEventListener('resize', updateViewport)
      vv?.removeEventListener('scroll', updateViewport)
      window.removeEventListener('resize', updateViewport)
    }
  }, [open])

  // Focus management & clear Assist stage when dialog closes (preserving history in View Chat)
  useEffect(() => {
    if (!open) return

    sound.hobOpen()
    previousFocusRef.current = document.activeElement as HTMLElement | null

    const focusTimer = setTimeout(() => {
      if (window.innerWidth >= 640) {
        const inputEl = dialogRef.current?.querySelector('input')
        inputEl?.focus({ preventScroll: true })
      }
    }, 50)

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false)
        return
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null)

        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      clearTimeout(focusTimer)
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus?.()
      setIsOrbReady(false)
      setShowAssistReply(false)
      setViewMode('assist')
    }
  }, [open, onOpenChange])

  const handleReset = () => {
    setMessages([])
    setShowAssistReply(false)
    setApiKeyMissing(false)
    setViewMode('assist')
    saveStoredMessages(storageKey, [])
  }

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim()
    if (!query || isStreaming) return

    sound.tap()
    sound.preload()
    setShowAssistReply(true)

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date(),
    }

    const conversationMessages = [...messages, userMessage]
    const assistantMessageId = `assistant-${Date.now()}`
    const updatedWithPlaceholder: Message[] = [
      ...conversationMessages,
      {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      },
    ]

    setMessages(updatedWithPlaceholder)
    saveStoredMessages(storageKey, conversationMessages)
    setInput('')
    setIsStreaming(true)
    setApiKeyMissing(false)

    // 30-second client-side timeout safeguard to prevent hanging indefinitely
    const abortController = new AbortController()
    const timeoutId = setTimeout(
      () => abortController.abort(new DOMException('Request timed out', 'AbortError')),
      30000
    )
    let finalAssistantContent = ''

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          messages: conversationMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          productContext: product
            ? {
              title: product.title,
              brand: product.brand,
              category: product.category,
              price: product.price,
              compareAtPrice: product.compareAtPrice,
              url: product.productUrl,
              deliveryInfo: product.deliveryInfo,
              supportInfo: product.supportInfo,
              specifications: product.specifications,
              features: product.features,
            }
            : undefined,
        }),
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Error connecting to Hob' }))
        if (response.status === 503 && errorData.error?.includes('OPENROUTER_API_KEY')) {
          setApiKeyMissing(true)
        }
        throw new Error(errorData.error || `Server returned ${response.status}`)
      }

      if (!response.body) {
        throw new Error('No response stream available')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        accumulated += decoder.decode(value, { stream: true })
        const currentText = accumulated
        finalAssistantContent = currentText

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, content: currentText } : msg
          )
        )
      }

      if (!accumulated.trim()) {
        finalAssistantContent = product?.title
          ? `The **${product.title}** is a featured appliance at ThreadHome, protected by our **2-Year Warranty** and **Free Insured Express Delivery**. Check the **Specifications** and **Features** tabs below for complete details!`
          : `I'm **Hob**, your ThreadHome appliance expert! How can I assist you with appliance specifications or shopping today?`

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, content: finalAssistantContent } : msg
          )
        )
      }

      sound.aiReply()
    } catch (err) {
      clearTimeout(timeoutId)
      const isAbort = err instanceof Error && err.name === 'AbortError'
      if (!isAbort) sound.error()
      if (!isAbort && process.env.NODE_ENV === 'development') {
        console.warn('Hob chat error:', err)
      }
      const errorMsg = isAbort
        ? 'Response timed out. Please try asking again.'
        : err instanceof Error
          ? err.message
          : 'Unable to connect with Hob. Please try again shortly.'

      finalAssistantContent =
        finalAssistantContent ||
        `⚠️ ${errorMsg}\n\n*Hob specializes exclusively in home appliances and consumer electronics available on ThreadHome.*`

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? {
              ...msg,
              content: msg.content || finalAssistantContent,
            }
            : msg
        )
      )
    } finally {
      setIsStreaming(false)
      // Single clean write to localStorage once the reply settles (minimal write load)
      setMessages((prev) => {
        saveStoredMessages(storageKey, prev)
        return prev
      })
    }
  }

  const promptSuggestions = product
    ? [
      'What are the key specifications?',
      'What is the warranty coverage?',
      'Is it energy efficient?',
      'How is delivery handled?',
    ]
    : [
      'What refrigerator capacity do I need?',
      'Front load vs top load washer?',
      'What are the best 4K smart TVs?',
      'How does inverter tech save power?',
    ]

  const latestAssistantMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return messages[i]
    }
    return null
  }, [messages])

  const personaState: PersonaState = useMemo(() => {
    if (isStreaming) {
      return latestAssistantMessage?.content ? 'speaking' : 'thinking'
    }
    if (isInputFocused || input.trim().length > 0) {
      return 'listening'
    }
    return 'idle'
  }, [isStreaming, latestAssistantMessage?.content, isInputFocused, input])

  const savedHistoryCount = useMemo(
    () => messages.filter((m) => m.role === 'user').length,
    [messages]
  )

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex justify-center px-2.5 sm:px-6 font-switzer"
      style={
        mobileViewport
          ? {
              top: mobileViewport.offsetTop,
              height: mobileViewport.height,
              bottom: 'auto',
            }
          : undefined
      }
      role="presentation"
    >
      {/* Clear Click-Outside Dismiss Layer (No Background Blur or Dim) */}
      <div
        className="fixed inset-0 pointer-events-auto bg-transparent"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Dock-Aligned Container Matching max-w-4xl Dock Geometry Above Ask Hob */}
      <div
        className={`relative z-10 w-full max-w-4xl h-full pointer-events-none flex items-end justify-center sm:justify-end sm:pb-[78px] ${
          mobileViewport?.keyboardOpen
            ? 'pt-2 pb-2'
            : 'pt-2 pb-[calc(env(safe-area-inset-bottom,0px)+4.5rem)]'
        }`}
      >
        {/* Hob AI Assist Card Anchored Right Above Ask Hob */}
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Hob AI Assist"
          className={`pointer-events-auto relative w-full max-w-[430px] sm:h-[min(520px,calc(100dvh-9.5rem))] flex flex-col bg-[#f5f5f4] rounded-[20px] sm:rounded-[24px] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.2)] border border-black/[0.08] overflow-hidden origin-bottom sm:origin-bottom-right animate-in fade-in zoom-in-[0.98] duration-150 ${
            mobileViewport?.keyboardOpen
              ? 'h-full max-h-full'
              : 'h-[min(480px,calc(100%-0.5rem))]'
          }`}
        >
          {/* Single Persistent WebGL2 Persona Orb gliding smoothly between Assist Center & Header */}
          {orbLayout && (
            <motion.div
              aria-hidden={viewMode === 'history'}
              initial={{
                x: orbLayout.assistX,
                y: orbLayout.assistY,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: viewMode === 'history' ? orbLayout.headerX : orbLayout.assistX,
                y: viewMode === 'history' ? orbLayout.headerY : orbLayout.assistY,
                scale: viewMode === 'history' ? HEADER_ORB_SIZE / orbLayout.assistSize : 1,
                opacity: 1,
              }}
              transition={shouldReduceMotion ? { duration: 0 } : ORB_TRANSITION}
              style={{
                width: orbLayout.assistSize,
                height: orbLayout.assistSize,
                transformOrigin: 'center center',
              }}
              className="pointer-events-none absolute top-0 left-0 z-20 rounded-full flex items-center justify-center will-change-transform transform-gpu"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-[8%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#e2d9d5_32%,#7b6e68_68%,#1f1d1c_100%)] shadow-inner transition-opacity duration-300 ${
                  isOrbReady ? 'opacity-0' : 'opacity-100'
                }`}
              />
              <Persona
                variant="opal"
                state={personaState}
                onLoad={() => setIsOrbReady(true)}
                onPlay={() => setIsOrbReady(true)}
                className="relative z-10 w-full h-full"
              />
            </motion.div>
          )}

          {/* Top Minimal Header */}
          <div className="flex items-center justify-between px-4 pt-3.5 pb-1.5 sm:px-5 sm:pt-4 sm:pb-2 shrink-0 gap-2">
            <div className="flex items-center min-w-0">
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{ width: viewMode === 'history' ? HEADER_ORB_SIZE + 8 : 0 }}
                transition={
                  shouldReduceMotion || mobileViewport !== null
                    ? { duration: 0 }
                    : ORB_HEADER_SPACER_TRANSITION
                }
                className="inline-block shrink-0 h-6"
              />
              <span
                ref={hobTitleRef}
                className="text-[14px] sm:text-[15px] font-medium shimmer-text-dark tracking-[-0.01em] whitespace-nowrap shrink-0"
              >
                Hob AI
              </span>
              <span className="ml-1.5 sm:ml-2 text-xs text-neutral-400 truncate max-w-[165px] sm:max-w-[215px]">
                ·{' '}
                <TextMorph>
                  {viewMode === 'history'
                    ? `${messages.length} saved`
                    : product?.title || 'Appliance Assist'}
                </TextMorph>
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <AppTooltip content="Clear chat" side="bottom">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="size-7 rounded-lg flex items-center justify-center text-neutral-400 hover:text-neutral-900 hover:bg-black/[0.05] transition-colors cursor-pointer"
                    aria-label="Clear chat history"
                  >
                    <HugeiconsIcon icon={RefreshIcon} className="size-3.5" />
                  </button>
                </AppTooltip>
              )}

              <AppTooltip content="Close (Esc)" side="bottom">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="size-7 rounded-lg flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-black/[0.05] transition-colors cursor-pointer"
                  aria-label="Close chat"
                >
                  <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
                </button>
              </AppTooltip>
            </div>
          </div>

          {/* API Key Missing Alert */}
          {apiKeyMissing && (
            <div className="p-2.5 mx-3.5 sm:mx-4 mt-1 text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-xl leading-relaxed shrink-0">
              <p className="font-semibold">OpenRouter API Key Not Set</p>
              <p className="opacity-90">
                Add <code className="bg-amber-100 px-1 rounded font-mono">OPENROUTER_API_KEY</code> to{' '}
                <code className="bg-amber-100 px-1 rounded font-mono">.env.local</code> to enable Hob.
              </p>
            </div>
          )}

          {/* Stacked Body Views (Both kept mounted in layout for instant orb coordinate & smooth crossfade) */}
          <div className="relative flex-1 min-h-0 overflow-hidden [contain:layout_style_paint]">
            {/* Assist Center Stage */}
            <div
              aria-hidden={viewMode !== 'assist'}
              className={`absolute inset-0 px-4 py-2 sm:px-5 sm:py-3 flex flex-col items-center justify-center transition-[opacity,visibility] duration-200 ${
                viewMode === 'assist' ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'
              }`}
            >
              {/* Measured Center Slot for Persistent Persona Orb */}
              <div
                ref={assistSlotRef}
                className={`relative sm:size-28 rounded-full flex items-center justify-center shrink-0 sm:mb-4 ${
                  mobileViewport?.keyboardOpen
                    ? 'size-[clamp(64px,16vw,84px)] mb-2'
                    : 'size-[clamp(112px,30vw,148px)] mb-3'
                }`}
              >
                {!orbLayout && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#e2d9d5_32%,#7b6e68_68%,#1f1d1c_100%)] shadow-inner"
                  />
                )}
              </div>

              {/* Stage Content: Shows fresh prompt after reopen; streams/scrolls active session replies */}
              <div
                ref={stageScrollRef}
                className="w-full max-w-[364px] min-h-0 flex-1 flex items-center justify-center text-center"
              >
                {showAssistReply && isStreaming && !latestAssistantMessage?.content ? (
                  <p className="text-[15px] sm:text-[16px] text-neutral-500 font-normal animate-pulse">
                    Thinking...
                  </p>
                ) : showAssistReply && latestAssistantMessage?.content ? (
                  <ScrollArea
                    type="always"
                    className="w-full h-full max-h-[168px] sm:max-h-[195px] [&_[data-slot=scroll-area-viewport]]:overscroll-contain [&_[data-slot=scroll-area-viewport]]:touch-pan-y [&_[data-slot=scroll-area-viewport]]:[-webkit-overflow-scrolling:touch]"
                  >
                    <div className="text-left sm:text-center pl-1 pr-3 py-0.5">
                      {renderFormattedText(latestAssistantMessage.content, true)}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="space-y-1.5 px-1">
                    <p className="text-[15px] sm:text-[17px] text-neutral-500 font-normal leading-snug">
                      <TextMorph>
                        {product?.title
                          ? 'What do you want to know about this product?'
                          : 'What do you want to know about appliances today?'}
                      </TextMorph>
                    </p>
                    {product?.price && (
                      <p className="text-xs text-neutral-400 font-medium tabular-nums">
                        ₹{product.price.toLocaleString('en-IN')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Previous Chat History View (Persisted in localStorage) */}
            <div
              ref={historyScrollRef}
              aria-hidden={viewMode !== 'history'}
              className={`absolute inset-0 flex flex-col transition-[opacity,visibility] duration-200 ${
                viewMode === 'history' ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'
              }`}
            >
              <ScrollArea
                type="auto"
                className="flex-1 min-h-0 px-3 sm:px-4 [&_[data-slot=scroll-area-viewport]]:overscroll-contain [&_[data-slot=scroll-area-viewport]]:touch-pan-y [&_[data-slot=scroll-area-viewport]]:[-webkit-overflow-scrolling:touch]"
              >
                <div className="py-2.5 sm:py-3 pr-2 sm:pr-2.5 space-y-2.5 sm:space-y-3 text-[13px] sm:text-[14px] min-h-full flex flex-col">
                  {messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 py-12 sm:py-16">
                      <p className="text-sm font-medium text-neutral-600">No previous chat yet</p>
                      <p className="text-xs text-neutral-400 mt-1">
                        Ask Hob AI a question below and your conversation will be saved here.
                      </p>
                    </div>
                  ) : (
                    <>
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[90%] sm:max-w-[88%] rounded-2xl px-3 sm:px-3.5 py-2 text-[13px] sm:text-[14px] leading-relaxed ${msg.role === 'user'
                              ? 'bg-neutral-900 text-white rounded-tr-xs'
                              : 'bg-white text-neutral-900 border border-black/[0.06] rounded-tl-xs shadow-2xs'
                              }`}
                          >
                            {msg.role === 'assistant' ? (
                              msg.content ? (
                                <div>{renderFormattedText(msg.content)}</div>
                              ) : isStreaming ? (
                                <span className="text-xs text-neutral-400 animate-pulse">
                                  Thinking...
                                </span>
                              ) : (
                                <span className="text-xs text-neutral-400 italic">Ready to help.</span>
                              )
                            ) : (
                              <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                            )}
                          </div>
                          <span className="text-[10px] text-neutral-400 mt-1 px-1 tabular-nums">
                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Horizontal Quick-Suggestion Pills (Smooth Mobile Touch Scroll + Snap) */}
          <div className="relative px-3 sm:px-4 pb-2 sm:pb-2.5 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-hide overscroll-x-contain touch-pan-x snap-x snap-mandatory scroll-smooth pr-6 [mask-image:linear-gradient(to_right,#000_0%,#000_88%,transparent_100%)]">
              {promptSuggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => sendMessage(suggestion)}
                  className="snap-start px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-white hover:bg-neutral-50 active:scale-[0.98] disabled:opacity-50 text-xs sm:text-[13px] font-medium text-neutral-900 border border-black/[0.06] shadow-2xs whitespace-nowrap transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer shrink-0"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom White Composer Card with Input + View Chat + Send */}
          <div className="px-3 pb-3 sm:px-4 sm:pb-4 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage()
              }}
              className="bg-white rounded-[16px] border border-black/[0.07] shadow-2xs overflow-hidden"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                placeholder={
                  product?.brand ? `Ask me anything about ${product.brand}...` : 'Ask me anything...'
                }
                aria-label="Ask Hob AI anything"
                className="w-full px-3 sm:px-3.5 pt-2.5 sm:pt-3 pb-2 sm:pb-2.5 text-base sm:text-[14px] text-neutral-900 placeholder:text-neutral-400 bg-transparent outline-none"
              />

              <div className="flex items-center justify-between px-2.5 sm:px-3 py-1.5 sm:py-2 border-t border-black/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    if (viewMode === 'history') sound.back()
                    else sound.tap()
                    setViewMode((prev) => (prev === 'assist' ? 'history' : 'assist'))
                  }}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${viewMode === 'history'
                    ? 'bg-neutral-100 text-neutral-950'
                    : 'text-neutral-800 hover:bg-neutral-100/80'
                    }`}
                  aria-label={viewMode === 'history' ? 'Back to Hob Assist orb view' : 'View previous chat'}
                >
                  <HugeiconsIcon
                    icon={viewMode === 'history' ? AiSparklesIcon : MessageMultiple01Icon}
                    className="size-4 text-neutral-800"
                  />
                  <TextMorph>
                    {viewMode === 'history' ? 'Assist View' : 'View Chat'}
                  </TextMorph>
                  {viewMode === 'assist' && savedHistoryCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-neutral-200/80 text-[11px] font-medium text-neutral-700 tabular-nums leading-tight">
                      <TextMorph>{savedHistoryCount}</TextMorph>
                    </span>
                  )}
                </button>

                <AppTooltip
                  content={
                    isStreaming
                      ? 'Hob is thinking...'
                      : isUserTyping
                        ? 'Send message'
                        : 'Type a question to send'
                  }
                  side="top"
                >
                  <button
                    type="submit"
                    disabled={!input.trim() || isStreaming}
                    className={`size-8 rounded-lg flex items-center justify-center transition-colors ${
                      isUserTyping && input.trim() && !isStreaming
                        ? 'text-neutral-900 hover:text-black hover:bg-neutral-100 cursor-pointer active:scale-95'
                        : isUserTyping
                          ? 'text-neutral-300 cursor-not-allowed'
                          : 'text-neutral-700 cursor-default'
                    }`}
                    aria-label={isUserTyping ? 'Send message to Hob' : 'Hob AI appliance assistant'}
                  >
                    {isUserTyping || isStreaming ? (
                      <motion.span
                        key="send-icon"
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.23, 1, 0.32, 1] }}
                        className="inline-flex items-center justify-center"
                      >
                        <HugeiconsIcon icon={SentIcon} className="size-5" />
                      </motion.span>
                    ) : (
                      <motion.span
                        key={`idle-icon-${idleIconIndex}`}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 4, scale: 0.88 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: [0.23, 1, 0.32, 1] }}
                        className="inline-flex items-center justify-center"
                      >
                        <HugeiconsIcon
                          icon={IDLE_APPLIANCE_ICONS[idleIconIndex]}
                          className="size-[18px]"
                        />
                      </motion.span>
                    )}
                  </button>
                </AppTooltip>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

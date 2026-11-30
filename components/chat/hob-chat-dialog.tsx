'use client'

import React, { useState, useEffect, useRef, useMemo } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  SentIcon,
  Cancel01Icon,
  RefreshIcon,
  AiSparklesIcon,
  MessageMultiple01Icon,
} from '@hugeicons/core-free-icons'
import { AppTooltip } from '@/components/ui/tooltip'
import { Persona, type PersonaState } from '@/components/ai-elements/persona'
import { TextMorph } from '@/components/ui/text-morph'
import { ScrollArea } from '@/components/ui/scroll-area'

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
      raw = new URL(product.productUrl, 'http://localhost').pathname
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
  const [isOrbReady, setIsOrbReady] = useState(false)
  const hasLoadedStorageRef = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const stageScrollRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  // Hydrate persisted history lazily on first open with minimal localStorage reads
  useEffect(() => {
    if (!open || hasLoadedStorageRef.current) return
    hasLoadedStorageRef.current = true
    const stored = loadStoredMessages(storageKey)
    if (stored.length > 0) {
      setMessages(stored)
    }
  }, [open, storageKey])

  // Reset storage load flag if product context changes
  useEffect(() => {
    hasLoadedStorageRef.current = false
  }, [storageKey])

  // Keep stage or history scrolled smoothly
  useEffect(() => {
    if (!open) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    const behavior = prefersReduced ? 'auto' : 'smooth'

    if (viewMode === 'history') {
      messagesEndRef.current?.scrollIntoView({ behavior })
    } else if (stageScrollRef.current && isStreaming) {
      const viewport = stageScrollRef.current.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]')
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight
      }
    }
  }, [messages, isStreaming, open, viewMode])

  // Focus management: focus composer on open, trap Tab inside dialog, restore opener focus on close
  useEffect(() => {
    if (!open) return

    previousFocusRef.current = document.activeElement as HTMLElement | null

    const focusTimer = setTimeout(() => {
      const inputEl = dialogRef.current?.querySelector('input')
      inputEl?.focus({ preventScroll: true })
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
    }
  }, [open, onOpenChange])

  const handleReset = () => {
    setMessages([])
    setApiKeyMissing(false)
    setViewMode('assist')
    saveStoredMessages(storageKey, [])
  }

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim()
    if (!query || isStreaming) return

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

    // 25-second client-side timeout safeguard to prevent hanging indefinitely
    const abortController = new AbortController()
    const timeoutId = setTimeout(() => abortController.abort(), 25000)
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
    } catch (err) {
      clearTimeout(timeoutId)
      console.error('Hob chat error:', err)
      const errorMsg =
        err instanceof Error && err.name === 'AbortError'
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
      role="presentation"
    >
      {/* Clear Click-Outside Dismiss Layer (No Background Blur or Dim) */}
      <div
        className="fixed inset-0 pointer-events-auto bg-transparent"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Dock-Aligned Container Matching max-w-4xl Dock Geometry Above Ask Hob */}
      <div className="relative z-10 w-full max-w-4xl h-full pointer-events-none flex items-end justify-center sm:justify-end pb-[72px] sm:pb-[78px]">
        {/* Hob AI Assist Card Anchored Right Above Ask Hob */}
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Hob AI Assist"
          className="pointer-events-auto relative w-full max-w-[430px] h-[min(520px,calc(100dvh-9.5rem))] flex flex-col bg-[#f5f5f4] rounded-[24px] shadow-[0_20px_50px_-14px_rgba(0,0,0,0.2)] border border-black/[0.08] overflow-hidden origin-bottom sm:origin-bottom-right animate-in fade-in slide-in-from-bottom-2 zoom-in-[0.97] duration-200"
        >
          {/* Top Minimal Header */}
          <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">

              <span className="text-[15px] font-medium text-neutral-900 tracking-[-0.01em] whitespace-nowrap">
                Hob AI
              </span>
              {product?.title && (
                <span className="text-xs text-neutral-400 truncate max-w-[200px] hidden sm:inline">
                  · {product.title}
                </span>
              )}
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
            <div className="p-2.5 mx-4 mt-1 text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-xl leading-relaxed shrink-0">
              <p className="font-semibold">OpenRouter API Key Not Set</p>
              <p className="opacity-90">
                Add <code className="bg-amber-100 px-1 rounded font-mono">OPENROUTER_API_KEY</code> to{' '}
                <code className="bg-amber-100 px-1 rounded font-mono">.env.local</code> to enable Hob.
              </p>
            </div>
          )}

          {/* Main Center Body: Keep Assist Stage mounted so WebGL2 Persona orb never flickers/reloads when toggling View Chat */}
          <div
            className={
              viewMode === 'assist'
                ? 'flex-1 min-h-0 px-5 py-3 flex flex-col items-center justify-center'
                : 'hidden'
            }
          >
            {/* Ambient Interactive Persona Orb */}
            <div className="relative size-24 sm:size-28 rounded-full flex items-center justify-center shrink-0 mb-4">
              <span
                aria-hidden="true"
                className={`absolute inset-2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#e2d9d5_32%,#7b6e68_68%,#1f1d1c_100%)] shadow-inner transition-opacity duration-300 ${isOrbReady ? 'opacity-0' : 'opacity-100'
                  }`}
              />
              <Persona
                variant="opal"
                state={personaState}
                onLoad={() => setIsOrbReady(true)}
                onPlay={() => setIsOrbReady(true)}
                className="relative z-10 size-24 sm:size-28"
              />
            </div>

            {/* Stage Content with Slim Vertical Scrollbar for Long Responses */}
            <div ref={stageScrollRef} className="w-full max-w-[364px] text-center">
              {isStreaming && !latestAssistantMessage?.content ? (
                <p className="text-[16px] text-neutral-500 font-normal animate-pulse">
                  Thinking.
                </p>
              ) : latestAssistantMessage?.content ? (
                <ScrollArea type="always" className="w-full max-h-[175px]">
                  <div className="text-left sm:text-center pl-1 pr-3 py-0.5">
                    {renderFormattedText(latestAssistantMessage.content, true)}
                  </div>
                </ScrollArea>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-[16px] sm:text-[17px] text-neutral-500 font-normal leading-snug">
                    {product?.title
                      ? 'What do you want to know about this product?'
                      : 'What do you want to know about appliances today?'}
                  </p>
                  {product?.price && (
                    <p className="text-xs text-neutral-400 font-medium tabular-nums">
                      <TextMorph>₹{product.price.toLocaleString('en-IN')}</TextMorph>
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Previous Chat History View (Persisted in localStorage) */}
          {viewMode === 'history' && (
            <ScrollArea type="auto" className="flex-1 min-h-0 px-4">
              <div className="py-3 pr-2.5 space-y-3 text-[14px] min-h-full flex flex-col">
                {messages.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-16">
                    <p className="text-sm font-medium text-neutral-600">No previous chat yet</p>
                    <p className="text-xs text-neutral-400 mt-1">
                      Ask Hob a question below and your conversation will be saved here.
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
                          className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed ${msg.role === 'user'
                            ? 'bg-neutral-900 text-white rounded-tr-xs'
                            : 'bg-white text-neutral-900 border border-black/[0.06] rounded-tl-xs shadow-2xs'
                            }`}
                        >
                          {msg.role === 'assistant' ? (
                            msg.content ? (
                              <div>{renderFormattedText(msg.content)}</div>
                            ) : isStreaming ? (
                              <span className="text-xs text-neutral-400 animate-pulse">Thinking.</span>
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
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>
            </ScrollArea>
          )}

          {/* Horizontal Quick-Suggestion Pills (Matching Reference UI) */}
          <div className="relative px-4 pb-2.5 shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pr-6 [mask-image:linear-gradient(to_right,#000_0%,#000_88%,transparent_100%)]">
              {promptSuggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => sendMessage(suggestion)}
                  className="px-3.5 py-2 rounded-full bg-white hover:bg-neutral-50 active:scale-[0.98] disabled:opacity-50 text-[13px] font-medium text-neutral-900 border border-black/[0.06] shadow-2xs whitespace-nowrap transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer shrink-0"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Bottom White Composer Card with Input + View Chat + Send */}
          <div className="px-4 pb-4 shrink-0">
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
                className="w-full px-3.5 pt-3 pb-2.5 text-[14px] text-neutral-900 placeholder:text-neutral-400 bg-transparent outline-none"
              />

              <div className="flex items-center justify-between px-3 py-2 border-t border-black/[0.06]">
                <button
                  type="button"
                  onClick={() => setViewMode((prev) => (prev === 'assist' ? 'history' : 'assist'))}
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

                <AppTooltip content={isStreaming ? 'Hob is thinking...' : 'Send message'} side="top">
                  <button
                    type="submit"
                    disabled={!input.trim() || isStreaming}
                    className="size-8 rounded-lg flex items-center justify-center text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100 disabled:text-neutral-300 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer active:scale-95"
                    aria-label="Send message to Hob"
                  >
                    <HugeiconsIcon icon={SentIcon} className="size-4" />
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

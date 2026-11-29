'use client'

import React, { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  BotIcon,
  SentIcon,
  Cancel01Icon,
  RefreshIcon,
  AiSparklesIcon,
} from '@hugeicons/core-free-icons'
import { AppTooltip } from '@/components/ui/tooltip'
import { SmoothInput } from '@/components/ui/skiper-ui/skiper106'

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

interface HobChatDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: ProductChatContext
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

function renderFormattedText(text: string) {
  const lines = text.split('\n')
  const blocks: React.ReactNode[] = []
  let listItems: React.ReactNode[] = []

  const flushList = (keySuffix: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keySuffix}`} className="my-1 ml-4 list-disc space-y-1 pl-1">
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
        <li key={`li-${lineIndex}`} className="text-[14px] leading-relaxed">
          {renderInlineMarkdown(content)}
        </li>
      )
      return
    }

    flushList(lineIndex)

    if (!trimmed) {
      blocks.push(<div key={`gap-${lineIndex}`} className="h-1.5" />)
      return
    }

    blocks.push(
      <p key={`p-${lineIndex}`} className="my-1 text-[14px] leading-relaxed">
        {renderInlineMarkdown(line)}
      </p>
    )
  })

  flushList(lines.length)
  return blocks
}

export function HobChatDialog({ open, onOpenChange, product }: HobChatDialogProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [apiKeyMissing, setApiKeyMissing] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  // Initialize conversation with contextual welcome when opening
  useEffect(() => {
    if (open) {
      if (messages.length === 0) {
        const welcomeText = product?.title
          ? `Hello! I'm **Hob**, your home appliance specialist at ThreadHome.\n\nI can help you with specifications, energy efficiency, delivery, or warranty coverage for the **${product.title}**.\n\nWhat can I answer for you today?`
          : `Hello! I'm **Hob**, your home appliance specialist at ThreadHome.\n\nI can assist you with product specifications, model comparisons, dimensions, and shopping on ThreadHome. How can I help you today?`

        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            content: welcomeText,
            timestamp: new Date(),
          },
        ])
      }
    }
  }, [open, product?.title, messages.length])

  // Auto-scroll to bottom honoring prefers-reduced-motion
  useEffect(() => {
    if (open) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
      messagesEndRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
      })
    }
  }, [messages, isStreaming, open])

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
    }
  }, [open, onOpenChange])

  const handleReset = () => {
    setMessages([])
    setApiKeyMissing(false)
    const welcomeText = product?.title
      ? `Conversation restarted. Ready to answer questions about the **${product.title}** or our appliances!`
      : `Conversation restarted. How can I assist you with ThreadHome appliances today?`
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: welcomeText,
        timestamp: new Date(),
      },
    ])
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

    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInput('')
    setIsStreaming(true)
    setApiKeyMissing(false)

    // Placeholder assistant message for streaming
    const assistantMessageId = `assistant-${Date.now()}`
    setMessages((prev) => [
      ...prev,
      {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
      },
    ])

    // 25-second client-side timeout safeguard to prevent hanging indefinitely
    const abortController = new AbortController()
    const timeoutId = setTimeout(() => abortController.abort(), 25000)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          messages: newMessages.map((m) => ({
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

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, content: currentText } : msg
          )
        )
      }

      // Safeguard: Ensure content is never left empty
      if (!accumulated.trim()) {
        const fallbackText = product?.title
          ? `The **${product.title}** is a featured appliance at ThreadHome, protected by our **2-Year Warranty** and **Free Insured Express Delivery**. Check the **Specifications** and **Features** tabs below for complete details!`
          : `I'm **Hob**, your ThreadHome appliance expert! How can I assist you with appliance specifications or shopping today?`

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? { ...msg, content: fallbackText } : msg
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

      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantMessageId
            ? {
                ...msg,
                content:
                  msg.content ||
                  `⚠️ ${errorMsg}\n\n*Hob specializes exclusively in home appliances and consumer electronics available on ThreadHome.*`,
              }
            : msg
        )
      )
    } finally {
      setIsStreaming(false)
    }
  }

  const promptSuggestions = product
    ? [
        'What are the key specifications?',
        'What is the warranty coverage?',
        'Is it energy efficient?',
        'Where can I find full specs on page?',
      ]
    : [
        'What refrigerator capacity do I need for 4 people?',
        'Front load vs top load washing machine?',
        'What are the best 4K smart TVs?',
        'How does inverter technology save electricity?',
      ]

  if (!open) return null

  return (
    <>
      {/* Semi-transparent Backdrop for mobile/smaller screens */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs transition-opacity sm:hidden"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />

      {/* Hob Chatbot Floating Panel */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Chat with Hob - Appliance Expert"
        className="fixed inset-x-2 bottom-2 top-16 sm:top-auto sm:inset-x-auto sm:bottom-6 sm:right-6 z-50 w-auto sm:w-[420px] sm:h-[620px] max-h-[92vh] flex flex-col bg-white rounded-3xl shadow-lg border border-neutral-200/90 overflow-hidden font-switzer animate-in fade-in slide-in-from-bottom-4 sm:slide-in-from-right-4 duration-300"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-100 bg-neutral-50/70">
          <div className="flex items-center gap-3">
            <div className="relative size-10 rounded-2xl bg-black text-white flex items-center justify-center shadow-xs shrink-0">
              <HugeiconsIcon icon={BotIcon} className="size-5 text-white" />
              <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
            </div>
            <div className="flex items-center gap-2 translate-y-[2px]">
              <span className="text-base font-normal text-neutral-900 tracking-tight leading-none">Hob</span>
              <span className="text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 bg-neutral-200/80 text-neutral-700 rounded-md leading-none">
                Appliance Expert
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <AppTooltip content="Restart conversation" side="bottom">
              <button
                type="button"
                onClick={handleReset}
                className="size-8 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors cursor-pointer"
                aria-label="Restart conversation"
              >
                <HugeiconsIcon icon={RefreshIcon} className="size-4" />
              </button>
            </AppTooltip>

            <AppTooltip content="Close chat (Esc)" side="bottom">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="size-8 rounded-xl flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors cursor-pointer"
                aria-label="Close chat"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
              </button>
            </AppTooltip>
          </div>
        </div>

        {/* Product Context Banner (when opened on a product page) */}
        {product && (
          <div className="px-4 py-2.5 bg-neutral-100/70 border-b border-neutral-200 flex items-center gap-3">
            {product.productImage && (
              <div className="relative size-12 rounded-[14px] bg-white overflow-hidden shrink-0 ">
                <Image
                  src={product.productImage}
                  alt={product.title}
                  fill
                  sizes="48px"
                  className="object-contain p-0.5"
                />
              </div>
            )}
            <div className="flex-1 min-w-0 ">
              <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-medium truncate">
                Consulting on
              </p>
              <p className="text-[14px] font-medium text-neutral-900 truncate leading-snug">
                {product.title}
              </p>
            </div>
            {product.price && (
              <span className="text-[14px] font-semibold text-neutral-900 tabular-nums shrink-0">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
            )}
          </div>
        )}

        {/* API Key Missing Alert */}
        {apiKeyMissing && (
          <div className="p-3 mx-4 my-2 text-[14px] bg-amber-50 border border-amber-200 text-amber-800 rounded-xl leading-relaxed">
            <p className="font-semibold mb-1">⚠️ OpenRouter API Key Not Set</p>
            <p className="text-xs">
              Add <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">OPENROUTER_API_KEY</code> to your{' '}
              <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">.env.local</code> file to enable Hob.
            </p>
          </div>
        )}

        {/* Messages Scroll Area - All inner chat text 14px */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 text-[14px]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[86%] rounded-2xl px-4 py-2.5 transition-all text-[14px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-black text-white rounded-tr-xs shadow-xs'
                    : 'bg-neutral-100/90 text-neutral-900 border border-neutral-200/60 rounded-tl-xs'
                }`}
              >
                {msg.role === 'assistant' ? (
                  msg.content ? (
                    <div>{renderFormattedText(msg.content)}</div>
                  ) : isStreaming ? (
                    <div className="flex items-center gap-2 py-1 text-neutral-500">
                      <div className="flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:-0.3s]" />
                        <span className="size-1.5 rounded-full bg-neutral-400 animate-bounce [animation-delay:-0.15s]" />
                        <span className="size-1.5 rounded-full bg-neutral-400 animate-bounce" />
                      </div>
                      <span className="text-[12px] text-neutral-400 font-medium select-none">
                        Hob is reviewing specs...
                      </span>
                    </div>
                  ) : (
                    <div className="text-[13px] text-neutral-500 italic">
                      Ready to help. Please ask your question.
                    </div>
                  )
                ) : (
                  <p className="leading-relaxed whitespace-pre-wrap text-[14px]">{msg.content}</p>
                )}
              </div>
              <span className="text-[11px] text-neutral-400 mt-1 px-1">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))}

          {/* Quick Suggestion Chips - 14px text */}
          {messages.length <= 2 && !isStreaming && (
            <div className="pt-2">
              <p className="text-[11px] uppercase tracking-wider font-semibold mb-2 flex items-center gap-1.5 text-neutral-500">
                <HugeiconsIcon icon={AiSparklesIcon} className="size-3 text-neutral-500" />
                <span className="shimmer-text">Suggested Questions</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {promptSuggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="text-[14px] px-3.5 py-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-200/80 transition-colors text-left cursor-pointer leading-normal"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Composer with Skiper SmoothInput */}
        <div className="p-3 border-t border-neutral-100 bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage()
            }}
            className="flex items-center gap-2"
          >
            <div className="flex-1">
              <SmoothInput
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  product?.brand
                    ? `Ask Hob about ${product.brand}...`
                    : 'Ask about specifications, dimensions, features...'
                }
                aria-label="Ask Hob about appliances"
                wrapperClassName="w-full text-[14px] py-2 px-3 rounded-xl bg-neutral-50 has-[:focus-visible]:outline-neutral-900 border border-neutral-200/80"
                className="text-[14px] text-neutral-900 placeholder:text-neutral-400"
                fontSize={14}
              />
            </div>

            <AppTooltip content={isStreaming ? 'Hob is typing...' : 'Send message'} side="top">
              <button
                type="submit"
                disabled={!input.trim() || isStreaming}
                className="size-10 rounded-2xl bg-black text-white flex items-center justify-center hover:bg-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all shrink-0 cursor-pointer shadow-xs active:scale-95"
                aria-label="Send message to Hob"
              >
                <HugeiconsIcon icon={SentIcon} className="size-4" />
              </button>
            </AppTooltip>
          </form>
          <p className="text-[10px] text-neutral-400 text-center mt-2 font-medium">
            Hob strictly specializes in ThreadHome appliances & consumer electronics.
          </p>
        </div>
      </div>
    </>
  )
}

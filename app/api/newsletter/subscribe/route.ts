import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabaseClient } from '@/lib/supabase/server'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NEWSLETTER_NOTE_TAG = 'newsletter_subscription'

const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 10
const ipRateLimits = new Map<string, { count: number; resetAt: number }>()

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  if (ipRateLimits.size > 1000) {
    for (const [key, entry] of ipRateLimits.entries()) {
      if (now >= entry.resetAt) ipRateLimits.delete(key)
    }
  }

  const current = ipRateLimits.get(ip)
  if (!current || now >= current.resetAt) {
    ipRateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return true
  }

  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false
  }

  current.count += 1
  return true
}

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again in a moment.' },
      { status: 429 }
    )
  }

  let body: { email?: unknown }
  try {
    body = (await request.json()) as { email?: unknown }
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim() : ''
  if (!rawEmail) {
    return NextResponse.json({ error: 'Please fill out this field.' }, { status: 400 })
  }

  const normalizedEmail = rawEmail.toLowerCase()
  if (normalizedEmail.length > 255 || !EMAIL_REGEX.test(normalizedEmail)) {
    return NextResponse.json(
      { error: 'Please enter a valid email address.' },
      { status: 400 }
    )
  }

  try {
    const supabase = await getServerSupabaseClient()

    const { data: existing, error: lookupError } = await supabase
      .from('contact_submissions')
      .select('id')
      .ilike('email', normalizedEmail)
      .eq('notes', NEWSLETTER_NOTE_TAG)
      .maybeSingle()

    if (lookupError) {
      throw lookupError
    }

    if (existing) {
      return NextResponse.json({
        subscribed: true,
        alreadySubscribed: true,
      })
    }

    const { error: insertError } = await supabase.from('contact_submissions').insert({
      first_name: 'Newsletter',
      last_name: 'Subscriber',
      email: normalizedEmail,
      help_category: 'Other',
      message: 'Subscribed to ThreadHome newsletter deals & updates',
      notes: NEWSLETTER_NOTE_TAG,
      status: 'new',
    })

    if (insertError) {
      throw insertError
    }

    return NextResponse.json(
      {
        subscribed: true,
        alreadySubscribed: false,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('[Newsletter Subscribe] Error:', error)
    return NextResponse.json(
      { error: 'Unable to subscribe right now. Please try again later.' },
      { status: 500 }
    )
  }
}

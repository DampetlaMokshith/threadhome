import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NEWSLETTER_NOTE_TAG = 'newsletter_subscription'

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)

  if (!(await checkDistributedRateLimit('newsletter-subscribe', clientIp, 10, 60_000))) {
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

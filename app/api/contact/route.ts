import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabaseClient } from '@/lib/supabase/server'
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const ALLOWED_CATEGORIES = new Set([
  'Order Inquiry',
  'Product Support',
  'Returns & Exchange',
  'Partnership',
  'Website Feedback',
  'Other',
])

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request)
  if (!(await checkDistributedRateLimit('contact-submit', clientIp, 6, 60_000))) {
    return NextResponse.json(
      { error: 'Too many inquiries submitted. Please wait a minute and try again.' },
      { status: 429 }
    )
  }

  let body: Record<string, unknown> | null = null
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const firstName = typeof body?.first_name === 'string' ? body.first_name.trim().slice(0, 100) : ''
  const lastName = typeof body?.last_name === 'string' ? body.last_name.trim().slice(0, 100) : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase().slice(0, 255) : ''
  const helpCategory =
    typeof body?.help_category === 'string' && ALLOWED_CATEGORIES.has(body.help_category)
      ? body.help_category
      : ''
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : ''

  if (!firstName || !lastName || !email || !helpCategory || !message) {
    return NextResponse.json({ error: 'Please fill in all required fields.' }, { status: 400 })
  }

  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
  }

  if (message.length < 5) {
    return NextResponse.json(
      { error: 'Message must be at least 5 characters long.' },
      { status: 400 }
    )
  }

  try {
    const supabase = await getServerSupabaseClient()
    const { data: submission, error } = await supabase
      .from('contact_submissions')
      .insert({
        first_name: firstName,
        last_name: lastName,
        email,
        help_category: helpCategory,
        message,
        status: 'new',
      })
      .select()
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json({ submission }, { status: 201 })
  } catch (error) {
    console.error('[/api/contact] Error:', error)
    return NextResponse.json(
      { error: 'Unable to submit your inquiry right now. Please try again later.' },
      { status: 500 }
    )
  }
}

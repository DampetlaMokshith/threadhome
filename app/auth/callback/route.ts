import { createClient, getServerSupabaseClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

const TRUSTED_FORWARDED_HOST_PATTERNS = [
  /^localhost(?::\d+)?$/i,
  /^127\.0\.0\.1(?::\d+)?$/,
  /^192\.168\.0\.\d{1,3}(?::\d+)?$/,
  /^threadhome(?:-[a-z0-9-]+)?\.vercel\.app$/i,
  /^[a-z0-9-]+\.devtunnels\.ms$/i,
  /^[a-z0-9-]+\.ngrok-free\.app$/i,
  /^[a-z0-9-]+\.ngrok-free\.dev$/i,
  /^[a-z0-9-]+\.lhr\.life$/i,
  /^[a-z0-9-]+\.trycloudflare\.com$/i,
]

function resolveRequestOrigin(request: Request, requestUrl: URL): string {
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  if (!forwardedHost) return requestUrl.origin

  let configuredHost = ''
  try {
    if (process.env.NEXT_PUBLIC_SITE_URL) {
      configuredHost = new URL(process.env.NEXT_PUBLIC_SITE_URL).host
    }
  } catch {
    configuredHost = ''
  }

  const isTrustedHost =
    forwardedHost === configuredHost ||
    TRUSTED_FORWARDED_HOST_PATTERNS.some((pattern) => pattern.test(forwardedHost))

  if (!isTrustedHost) return requestUrl.origin

  const rawProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
  const proto = rawProto === 'https' || rawProto === 'http' ? rawProto : requestUrl.protocol.replace(':', '')
  return `${proto}://${forwardedHost}`
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const authError = requestUrl.searchParams.get('error_description') || requestUrl.searchParams.get('error')
  const origin = resolveRequestOrigin(request, requestUrl)
  const rawNext = requestUrl.searchParams.get('next') ?? '/'

  let safeNext = '/'
  if (rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')) {
    try {
      const target = new URL(rawNext, origin)
      if (target.origin === origin) {
        safeNext = `${target.pathname}${target.search}${target.hash}`
      }
    } catch {
      safeNext = '/'
    }
  }

  if (authError && !code) {
    const loginUrl = new URL('/login', origin)
    if (safeNext !== '/') loginUrl.searchParams.set('next', safeNext)
    loginUrl.searchParams.set('error', authError)
    return NextResponse.redirect(loginUrl.toString())
  }

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (error) {
      const loginUrl = new URL('/login', origin)
      if (safeNext !== '/') loginUrl.searchParams.set('next', safeNext)
      loginUrl.searchParams.set('error', error.message || 'Authentication failed')
      return NextResponse.redirect(loginUrl.toString())
    }

    if (data?.user?.id && data.user.email) {
      try {
        const adminSupabase = await getServerSupabaseClient()
        const normalizedEmail = data.user.email.trim().toLowerCase()
        const { data: existingById } = await adminSupabase
          .from('users')
          .select('id')
          .eq('id', data.user.id)
          .maybeSingle()

        if (!existingById) {
          const { data: existingByEmail } = await adminSupabase
            .from('users')
            .select('id')
            .ilike('email', normalizedEmail)
            .maybeSingle()

          if (!existingByEmail) {
            await adminSupabase.from('users').insert({
              id: data.user.id,
              email: normalizedEmail,
            })
          }
        }
      } catch {
        // Non-blocking safeguard; Postgres auth trigger normally handles this
      }
    }
  }

  // Redirect to the validated internal path or home
  return NextResponse.redirect(`${origin}${safeNext}`)
}

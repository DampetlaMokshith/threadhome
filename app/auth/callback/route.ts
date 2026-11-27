import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const origin = requestUrl.origin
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

  if (code) {
    const supabase = await createClient()
    await supabase.auth.exchangeCodeForSession(code)
  }

  // Redirect to the validated internal path or home
  return NextResponse.redirect(`${origin}${safeNext}`)
}

import { createBrowserClient } from '@supabase/ssr'

function makeBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

let client: ReturnType<typeof makeBrowserClient> | undefined

export const createClient = () => {
  if (typeof window === 'undefined') {
    return makeBrowserClient()
  }
  if (!client) {
    client = makeBrowserClient()
  }
  return client
}

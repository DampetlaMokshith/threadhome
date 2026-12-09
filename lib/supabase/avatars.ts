import { getServerSupabaseClient } from './server'

interface AvatarCacheEntry {
  url: string | null
  expiresAt: number
}

const AVATAR_CACHE_TTL_MS = 5 * 60 * 1000
const avatarCache = new Map<string, AvatarCacheEntry>()

function extractAvatarUrl(metadata: Record<string, unknown> | undefined): string | null {
  if (!metadata) return null
  const candidate = metadata.avatar_url ?? metadata.picture
  return typeof candidate === 'string' && candidate.trim().length > 0 ? candidate.trim() : null
}

/**
 * Resolve Supabase Auth profile avatar URLs by reviewer email on the server.
 * Caches lookups briefly and degrades cleanly without ever exposing emails to the client.
 */
export async function getAvatarsByEmails(
  emails: Array<string | null | undefined>
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>()
  const normalizedSet = new Set(
    emails
      .filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
      .map((e) => e.trim().toLowerCase())
  )

  if (normalizedSet.size === 0) return result

  const now = Date.now()
  const missing = new Set<string>()

  for (const email of normalizedSet) {
    const cached = avatarCache.get(email)
    if (cached && cached.expiresAt > now) {
      result.set(email, cached.url)
    } else {
      missing.add(email)
    }
  }

  if (missing.size === 0) return result

  try {
    const supabase = await getServerSupabaseClient()

    // Fast path: match known `public.users` rows first and fetch individual auth records by ID
    const { data: publicUsers } = await supabase
      .from('users')
      .select('id, email')
      .in('email', Array.from(missing))

    if (publicUsers && publicUsers.length > 0) {
      await Promise.all(
        publicUsers.map(async (row) => {
          const normalized = typeof row.email === 'string' ? row.email.trim().toLowerCase() : ''
          if (!row.id || !normalized || !missing.has(normalized)) return
          const { data } = await supabase.auth.admin.getUserById(row.id)
          const url = extractAvatarUrl(data?.user?.user_metadata as Record<string, unknown> | undefined)
          avatarCache.set(normalized, { url, expiresAt: now + AVATAR_CACHE_TTL_MS })
          result.set(normalized, url)
          missing.delete(normalized)
        })
      )
    }

    // Fallback: bounded scan of Supabase Auth users with timeout so slow auth calls never stall ISR
    let page = 1
    const perPage = 200
    const fallbackDeadline = Date.now() + 2000
    while (missing.size > 0 && page <= 3 && Date.now() < fallbackDeadline) {
      const { data, error } = await Promise.race([
        supabase.auth.admin.listUsers({ page, perPage }),
        new Promise<{ data: null; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: null, error: new Error('Avatar lookup timeout') }), 1500)
        ),
      ])
      if (error || !data?.users?.length) break

      for (const user of data.users) {
        const email = user.email?.trim().toLowerCase()
        if (!email || !missing.has(email)) continue
        const url = extractAvatarUrl(user.user_metadata as Record<string, unknown> | undefined)
        avatarCache.set(email, { url, expiresAt: now + AVATAR_CACHE_TTL_MS })
        result.set(email, url)
        missing.delete(email)
      }

      if (data.users.length < perPage) break
      page += 1
    }
  } catch {
    // Graceful fallback: missing entries default cleanly to initials badges
  }

  // Negative-cache remaining unmatched emails to avoid repeated lookups on unassociated reviews
  for (const unmatched of missing) {
    avatarCache.set(unmatched, { url: null, expiresAt: now + AVATAR_CACHE_TTL_MS })
    result.set(unmatched, null)
  }

  return result
}

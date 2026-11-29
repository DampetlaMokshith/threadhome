/**
 * Ensure redirect paths remain strictly internal to ThreadHome.
 */
export function normalizeAuthNextPath(rawNext: string | null | undefined): string {
  if (!rawNext) return '/'
  if (!rawNext.startsWith('/') || rawNext.startsWith('//') || rawNext.startsWith('/\\')) {
    return '/'
  }
  if (rawNext.startsWith('/login') || rawNext.startsWith('/signup')) {
    return '/'
  }
  return rawNext
}

/**
 * Build a /login or /signup href while preserving an optional internal `next` return path.
 */
export function buildAuthHref(
  route: '/login' | '/signup',
  rawNext?: string | null
): string {
  const safeNext = normalizeAuthNextPath(rawNext)
  return safeNext === '/' ? route : `${route}?next=${encodeURIComponent(safeNext)}`
}

/**
 * Build a /login URL from the current browser path (or explicit fallback).
 */
export function getLoginUrl(nextPath?: string | null): string {
  const target =
    nextPath ??
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`
      : '/')
  return buildAuthHref('/login', target)
}

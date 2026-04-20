/**
 * Returns `next` only if it is a safe relative path on the current origin.
 * Otherwise returns the fallback. Prevents open-redirect attacks via
 * crafted query params like `?next=//evil.com` or `?next=/\evil.com`,
 * which some browsers normalise into protocol-relative URLs.
 */
export function safeRelativePath(
  next: string | null | undefined,
  fallback = '/'
): string {
  if (!next) return fallback
  if (!next.startsWith('/')) return fallback
  // Reject //, /\, and similar second-char escape attempts.
  if (next.length > 1 && (next[1] === '/' || next[1] === '\\')) return fallback
  return next
}

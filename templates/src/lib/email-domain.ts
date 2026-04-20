/**
 * Pure check: is `email` on `allowedDomain`?
 * - When allowedDomain is null/empty → all emails allowed.
 * - When email is null/empty → rejected (when restriction is set).
 *
 * No external dependencies — safe to import from anywhere and to test in
 * isolation.
 */
export function checkEmailDomain(
  email: string | null | undefined,
  allowedDomain: string | null | undefined
): boolean {
  if (!allowedDomain) return true
  if (!email) return false
  return email.toLowerCase().endsWith(`@${allowedDomain.toLowerCase()}`)
}

/**
 * Centralised access to required env vars.
 *
 * IMPORTANT: `NEXT_PUBLIC_*` vars are inlined into the client bundle ONLY when
 * referenced as a literal property access (`process.env.NEXT_PUBLIC_FOO`).
 * Computed access (`process.env[name]`) breaks the compiler's static analysis
 * and the value comes back undefined in the browser. So each var has its own
 * literal lookup below.
 */
function ensure(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `Missing required env var: ${name}. Set it in .env.local (see .env.example).`
    )
  }
  return value
}

export const env = {
  get SUPABASE_URL(): string {
    return ensure(process.env.NEXT_PUBLIC_SUPABASE_URL, 'NEXT_PUBLIC_SUPABASE_URL')
  },
  get SUPABASE_ANON_KEY(): string {
    return ensure(
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      'NEXT_PUBLIC_SUPABASE_ANON_KEY'
    )
  },
  /** Optional. When set, used by server actions for absolute URLs (e.g. email links). */
  get SITE_URL(): string | undefined {
    const v = process.env.NEXT_PUBLIC_SITE_URL
    return v ? v.replace(/\/$/, '') : undefined
  },
  /**
   * Optional. When set, restricts signup/sign-in to this email domain only.
   * Used by:
   *  - signup/login Server Actions (reject before hitting Supabase)
   *  - /auth/callback (reject post-OAuth, sign user out)
   *  - GoogleButton (passes `hd` to Google so the account picker filters to
   *    the matching Google Workspace).
   */
  get ALLOWED_EMAIL_DOMAIN(): string | null {
    const v = process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN
    return v ? v.toLowerCase() : null
  },
}

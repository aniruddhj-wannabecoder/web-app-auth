import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeRelativePath } from '@/lib/safe-redirect'
import { isAllowedEmail, emailRestrictionMessage } from '@/lib/auth-restrictions'

/**
 * OAuth callback (PKCE flow). Used by social providers like Google.
 * Email confirmation goes through /auth/confirm (token-hash flow) instead.
 *
 * Inputs we may receive (in order of precedence):
 *  - error / error_description: provider rejected (e.g. user clicked "Cancel"
 *    on Google's consent screen). Surface a friendly message.
 *  - code: success path. Exchange for a session.
 *
 * After session exchange, we re-check the email domain. The provider can
 * return any verified email regardless of the `hd` hint we passed, so this is
 * the security boundary — not the GoogleButton's `hd` parameter.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const next = safeRelativePath(searchParams.get('next'))

  const errorParam = searchParams.get('error')
  if (errorParam) {
    const description = searchParams.get('error_description') ?? errorParam
    const friendly =
      errorParam === 'access_denied'
        ? 'Sign-in was cancelled.'
        : description
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(friendly)}`
    )
  }

  const code = searchParams.get('code')
  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=Missing+auth+code`)
  }

  const supabase = await createClient()
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
  if (exchangeError) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(exchangeError.message)}`
    )
  }

  // Domain enforcement (post-OAuth). If the user's verified email isn't on the
  // allowed domain, sign them out immediately and bounce to login.
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!isAllowedEmail(user?.email)) {
    await supabase.auth.signOut()
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(emailRestrictionMessage())}`
    )
  }

  return NextResponse.redirect(`${origin}${next}`)
}

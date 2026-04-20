'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { env } from '@/lib/env'
import { isAllowedEmail, emailRestrictionMessage } from '@/lib/auth-restrictions'

async function resolveSiteOrigin(): Promise<string> {
  if (env.SITE_URL) return env.SITE_URL
  const h = await headers()
  const host = h.get('host')
  if (!host) {
    throw new Error(
      'Cannot resolve site origin: no host header and NEXT_PUBLIC_SITE_URL is unset.'
    )
  }
  const proto = h.get('x-forwarded-proto') ?? 'http'
  return `${proto}://${host}`
}

export async function requestReset(formData: FormData) {
  const raw = formData.get('email')
  if (typeof raw !== 'string' || raw.trim() === '') {
    redirect('/forgot-password?error=Missing+email')
  }
  const email = raw.trim()

  // Block disallowed domains *before* hitting Supabase. Supabase's
  // resetPasswordForEmail intentionally always returns success — we still
  // want a clear domain-restriction message to surface immediately.
  if (!isAllowedEmail(email)) {
    redirect(
      `/forgot-password?error=${encodeURIComponent(emailRestrictionMessage())}`
    )
  }

  const origin = await resolveSiteOrigin()
  const supabase = await createClient()

  // Note: resetPasswordForEmail returns success even if no account exists,
  // to prevent user enumeration. We mirror that with a generic message.
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/confirm?next=/reset-password`,
  })

  redirect(
    `/forgot-password?message=${encodeURIComponent(
      'If an account exists for that email, a reset link has been sent.'
    )}`
  )
}

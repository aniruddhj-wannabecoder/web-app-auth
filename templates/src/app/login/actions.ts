'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { env } from '@/lib/env'
import { isAllowedEmail, emailRestrictionMessage } from '@/lib/auth-restrictions'

/**
 * Resolve the public origin for absolute URLs in outbound emails.
 * Prefer NEXT_PUBLIC_SITE_URL (set per environment); fall back to the
 * request's host header, which is set on every Server Action POST.
 */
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

function readString(formData: FormData, field: string): string {
  const value = formData.get(field)
  if (typeof value !== 'string' || value.trim() === '') {
    redirect(`/login?error=${encodeURIComponent(`Missing ${field}`)}`)
  }
  return value.trim()
}

function rejectIfDisallowedEmail(email: string): void {
  if (!isAllowedEmail(email)) {
    redirect(`/login?error=${encodeURIComponent(emailRestrictionMessage())}`)
  }
}

export async function login(formData: FormData) {
  const email = readString(formData, 'email')
  const password = readString(formData, 'password')
  rejectIfDisallowedEmail(email)

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signup(formData: FormData) {
  const email = readString(formData, 'email')
  const password = readString(formData, 'password')
  rejectIfDisallowedEmail(email)

  const origin = await resolveSiteOrigin()
  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Token-hash confirmation flow; email template links to /auth/confirm.
      emailRedirectTo: `${origin}/auth/confirm`,
    },
  })

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  redirect(
    `/login?message=${encodeURIComponent('Check your email to confirm your account')}`
  )
}

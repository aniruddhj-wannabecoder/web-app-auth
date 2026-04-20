'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

const MIN_PASSWORD_LENGTH = 6

export async function updatePassword(formData: FormData) {
  const password = formData.get('password')
  const confirmPassword = formData.get('confirmPassword')

  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    redirect(
      `/reset-password?error=${encodeURIComponent(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
      )}`
    )
  }
  if (password !== confirmPassword) {
    redirect(
      `/reset-password?error=${encodeURIComponent('Passwords do not match')}`
    )
  }

  // updateUser requires an active session. The recovery flow's verifyOtp call
  // (in /auth/confirm) establishes that session, so by the time we get here
  // the user is authenticated.
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })

  if (error) {
    redirect(
      `/reset-password?error=${encodeURIComponent(error.message)}`
    )
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

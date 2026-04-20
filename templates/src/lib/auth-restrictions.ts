import { env } from './env'
import { checkEmailDomain } from './email-domain'

export { checkEmailDomain }

/**
 * Returns true if the email is allowed to sign up / sign in.
 * Reads NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN from env. When unset, all emails pass.
 */
export function isAllowedEmail(email: string | null | undefined): boolean {
  return checkEmailDomain(email, env.ALLOWED_EMAIL_DOMAIN)
}

export function emailRestrictionMessage(): string {
  const domain = env.ALLOWED_EMAIL_DOMAIN
  return domain
    ? `Only @${domain} email addresses are allowed.`
    : 'This email is not allowed.'
}

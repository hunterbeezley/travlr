/**
 * Invite and password reset emails sign someone in through what follows the #
 * in the link. Supabase often sends them to the home page, where nothing would
 * ask for a password.
 */
export const SET_PASSWORD_PATH = '/set-password'

/** Whether a page was opened from an invite or reset email, even an expired one */
export function isPasswordLink(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const type = params.get('type')
  return type === 'invite' || type === 'recovery' || params.get('error_code') === 'otp_expired'
}

// Read as the page loads, because Supabase clears it once it has signed in
export const arrivalHash = typeof window === 'undefined' ? '' : window.location.hash

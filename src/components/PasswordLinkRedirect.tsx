'use client'

import { useEffect } from 'react'
import { arrivalHash, isPasswordLink, SET_PASSWORD_PATH } from '@/lib/passwordLink'

/** Takes someone who opened an invite or reset email to where they set a password */
export default function PasswordLinkRedirect() {
  useEffect(() => {
    if (window.location.pathname === SET_PASSWORD_PATH || !isPasswordLink(arrivalHash)) return
    // A full page load, so the sign-in in progress starts again over there
    window.location.replace(SET_PASSWORD_PATH + arrivalHash)
  }, [])

  return null
}

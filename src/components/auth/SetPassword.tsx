'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'
import AuthField from './AuthField'
import AuthMessage from './AuthMessage'

const MIN_LENGTH = 8

/** Where invite and password reset emails lead. The link has already signed them in. */
export default function SetPassword() {
  const { user, loading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isDone, setIsDone] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (password !== confirmation) {
      setError("Those passwords don't match.")
      return
    }
    setError('')
    setIsSaving(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) setError(error.message)
      else setIsDone(true)
    } catch (err) {
      logger.error('Failed to set password:', err)
      setError("That didn't save. Check your connection and try again.")
    } finally {
      setIsSaving(false)
    }
  }

  if (loading) return <p role="status" style={{ textAlign: 'center' }}>Loading…</p>

  if (isDone) {
    return (
      <div className="form-container slide-up">
        <h1 className="form-title">You&apos;re all set</h1>
        <p className="form-subtitle" role="status">Use your new password next time you sign in.</p>
        <Link className="btn btn-primary w-full" href="/write">Write a story</Link>
        <p style={{ marginTop: '1rem', textAlign: 'center' }}><Link href="/">Read Portland stories</Link></p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="form-container slide-up">
        <h1 className="form-title">This link doesn&apos;t work any more</h1>
        <p className="form-subtitle">
          Links in emails work once and expire. Choose &ldquo;Forgot your password?&rdquo; when you sign
          in to get a new one, or ask whoever invited you to send another invite.
        </p>
        <Link className="btn btn-primary w-full" href="/login">Go to sign in</Link>
      </div>
    )
  }

  return (
    <div className="form-container slide-up">
      <h1 className="form-title">Choose a password</h1>
      <p className="form-subtitle">For {user.email}</p>
      {error && <AuthMessage tone="destructive">{error}</AuthMessage>}
      <form onSubmit={handleSubmit}>
        {/* Lets password managers save the right account */}
        <input type="email" name="email" autoComplete="username" value={user.email ?? ''} readOnly hidden />
        <AuthField
          id="new-password"
          label={`New password (at least ${MIN_LENGTH} characters)`}
          type="password"
          autoComplete="new-password"
          minLength={MIN_LENGTH}
          value={password}
          onChange={event => setPassword(event.target.value)}
        />
        <AuthField
          id="confirm-password"
          label="New password again"
          type="password"
          autoComplete="new-password"
          minLength={MIN_LENGTH}
          value={confirmation}
          onChange={event => setConfirmation(event.target.value)}
        />
        <button type="submit" className="btn btn-primary w-full" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </div>
  )
}

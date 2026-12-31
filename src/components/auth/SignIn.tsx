'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { logger } from '@/lib/logger'
import { SET_PASSWORD_PATH } from '@/lib/passwordLink'
import { supabase } from '@/lib/supabase'
import AuthField from './AuthField'
import AuthMessage from './AuthMessage'

type Mode = 'signin' | 'reset'

const COPY = {
  signin: { title: 'Welcome to Travlr', subtitle: 'Sign in to write, save and follow', submit: 'Sign In', busy: 'Signing in…' },
  reset: { title: 'Reset your password', subtitle: "We'll send you a password reset link", submit: 'Send Reset Link', busy: 'Sending reset link…' },
} as const

/** Accounts are by invitation for now (issue #215), so there is no way to sign up here */
export default function SignIn() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const copy = COPY[mode]

  const changeMode = (next: Mode) => {
    setMode(next)
    setPassword('')
    setError('')
    setSuccessMessage('')
  }

  const signIn = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (!error) {
      router.refresh()
    } else if (error.message === 'Invalid login credentials' || error.message.includes('Email not confirmed')) {
      setError("That email and password don't match. If you were invited, open the link in your invite email first.")
    } else {
      setError(error.message)
    }
  }

  const sendResetLink = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + SET_PASSWORD_PATH,
    })
    if (error) setError(error.message)
    else setSuccessMessage('If you have an account, a reset link is on its way. Check your inbox.')
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsBusy(true)
    setError('')
    setSuccessMessage('')
    try {
      await (mode === 'signin' ? signIn() : sendResetLink())
    } catch (err) {
      logger.error('Sign in or reset failed:', err)
      setError('Something went wrong. Check your connection and try again.')
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className="form-container slide-up">
      <h2 className="form-title">{copy.title}</h2>
      <p className="form-subtitle">{copy.subtitle}</p>

      {successMessage && <AuthMessage tone="success">{successMessage}</AuthMessage>}
      {error && <AuthMessage tone="destructive">{error}</AuthMessage>}

      <form onSubmit={handleSubmit}>
        <AuthField
          id="email"
          label="Email Address"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          disabled={isBusy}
          value={email}
          onChange={event => setEmail(event.target.value)}
        />
        {mode === 'signin' && (
          <AuthField
            id="password"
            label="Password"
            type="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            disabled={isBusy}
            value={password}
            onChange={event => setPassword(event.target.value)}
          />
        )}
        <button
          type="submit"
          disabled={isBusy || !email || (mode === 'signin' && !password)}
          className="btn btn-primary w-full"
          style={{ marginTop: '0.5rem' }}
        >
          {isBusy ? copy.busy : copy.submit}
        </button>
      </form>

      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        <button
          type="button"
          onClick={() => changeMode(mode === 'signin' ? 'reset' : 'signin')}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--accent)',
            fontSize: '0.875rem',
            cursor: 'pointer',
            textDecoration: 'underline',
            fontFamily: 'var(--font-body)',
          }}
        >
          {mode === 'signin' ? 'Forgot your password?' : '← Back to sign in'}
        </button>
      </div>

      <div style={{ marginTop: '1.5rem' }} className="text-center">
        <p className="text-sm text-muted">
          Travlr is invite-only for now. Anyone can read stories without an account.
        </p>
        <p className="text-sm text-muted">
          By signing in, you agree to our terms of service and privacy policy.
        </p>
      </div>
    </div>
  )
}

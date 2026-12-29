'use client'

import { useId, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { logger } from '@/lib/logger'
import styles from './Editor.module.css'

const USERNAME = /^[a-z0-9_]{3,30}$/
const UNIQUE_VIOLATION = '23505'

interface UsernameStepProps {
  userId: string
  heading: string
  onDone: (username: string) => void
}

function getProblem(username: string): string | null {
  if (username.length < 3) return 'Use at least 3 characters.'
  if (username.length > 30) return 'Use 30 characters or fewer.'
  if (!USERNAME.test(username)) return 'Use lowercase letters, numbers and underscores only.'
  return null
}

/**
 * Stories live at /s/username, so a writer needs one before they publish.
 * Asked here, where writing starts, rather than at the last step.
 */
export default function UsernameStep({ userId, heading, onDone }: UsernameStepProps) {
  const [username, setUsername] = useState('')
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const hintId = useId()
  const errorId = useId()

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const problem = getProblem(username)
    setError(problem ?? '')
    if (problem) return
    setIsSaving(true)
    const { data: taken } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .neq('id', userId)
      .maybeSingle()
    if (taken) {
      setIsSaving(false)
      return setError(`Someone already has ${username}. Try another.`)
    }
    const { error: saveError } = await supabase.from('users').update({ username }).eq('id', userId)
    setIsSaving(false)
    if (!saveError) return onDone(username)
    if (saveError.code === UNIQUE_VIOLATION) return setError(`Someone already has ${username}. Try another.`)
    logger.error('Failed to save username:', saveError.message)
    setError("That didn't save. Check your connection and try again.")
  }

  return (
    <form className={`${styles.card} ${styles.start}`} onSubmit={handleSubmit} noValidate>
      <h2 className={styles.startHeading}>{heading}</h2>
      <label className={styles.field}>
        <span>Username</span>
        <input
          value={username}
          onChange={event => setUsername(event.target.value.toLowerCase().replace(/\s/g, ''))}
          maxLength={30}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          aria-invalid={Boolean(error)}
        />
        <small id={hintId}>
          Your stories will live at /s/{username || 'yourname'}. Lowercase letters, numbers and underscores.
        </small>
      </label>
      {error && <p id={errorId} role="alert" className={styles.error}>{error}</p>}
      <button className={styles.primary} disabled={isSaving || !username}>
        {isSaving ? 'Saving…' : 'Use this username'}
      </button>
    </form>
  )
}

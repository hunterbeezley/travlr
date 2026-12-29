'use client'

import { useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { MessageCircle } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { logger } from '@/lib/logger'
import styles from './FeedbackButton.module.css'

type FeedbackType = 'bug' | 'feature' | 'other'
type Status = 'idle' | 'sending' | 'sent' | 'failed'

const TYPES: { value: FeedbackType; label: string; placeholder: string }[] = [
  { value: 'bug', label: 'Something broke', placeholder: 'What happened, and what did you expect?' },
  { value: 'feature', label: 'An idea', placeholder: 'What would you like Travlr to do?' },
  { value: 'other', label: 'Something else', placeholder: 'Tell us anything.' },
]

/**
 * A native dialog: it traps focus, closes on Escape and puts focus back on
 * the button that opened it. Opened with showModal, it sits in the top layer,
 * so the nav's backdrop-filter can't clip it.
 */
export default function FeedbackButton({ className = 'navbar-feedback-trigger' }: { className?: string }) {
  const { profile } = useAuth()
  const pathname = usePathname()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [feedback, setFeedback] = useState('')
  const [type, setType] = useState<FeedbackType>('bug')
  const [status, setStatus] = useState<Status>('idle')

  const close = () => dialogRef.current?.close()

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!feedback.trim()) return
    setStatus('sending')
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feedback: feedback.trim(),
          type,
          username: profile?.username || 'Anonymous',
          currentPage: pathname,
          userAgent: navigator.userAgent,
        }),
      })
      if (!response.ok) throw new Error(`Feedback returned ${response.status}`)
      setStatus('sent')
      setFeedback('')
    } catch (error) {
      logger.error('Error submitting feedback:', error)
      setStatus('failed')
    }
  }

  const placeholder = TYPES.find(item => item.value === type)?.placeholder

  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        aria-label="Send feedback"
        title="Send feedback"
        onClick={() => {
          setStatus('idle')
          dialogRef.current?.showModal()
        }}
      >
        <MessageCircle size={17} strokeWidth={2} aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="feedback-heading"
        onClick={event => {
          // The dialog itself is only hit outside its contents
          if (event.target === event.currentTarget) close()
        }}
      >
        <form className={styles.content} onSubmit={handleSubmit}>
          <div className={styles.header}>
            <h2 id="feedback-heading">Send feedback</h2>
            <button type="button" className={styles.quiet} onClick={close}>Close</button>
          </div>

          {status === 'sent' ? (
            <>
              <p role="status">Thanks. We read every message.</p>
              <button type="button" className={styles.primary} onClick={close}>Done</button>
            </>
          ) : (
            <>
              <fieldset className={styles.types}>
                <legend>What is it about?</legend>
                {TYPES.map(item => (
                  <label key={item.value}>
                    <input
                      type="radio"
                      name="feedback-type"
                      value={item.value}
                      checked={type === item.value}
                      onChange={() => setType(item.value)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </fieldset>

              <label className={styles.field}>
                <span>Your message</span>
                <textarea
                  value={feedback}
                  onChange={event => setFeedback(event.target.value)}
                  placeholder={placeholder}
                  rows={5}
                  required
                />
                <small>We&apos;ll see your username and that you were on {pathname}.</small>
              </label>

              {status === 'failed' && (
                <p role="alert" className={styles.error}>
                  That didn&apos;t send. Your message is still here. Check your connection and try again.
                </p>
              )}

              <button className={styles.primary} disabled={status === 'sending' || !feedback.trim()}>
                {status === 'sending' ? 'Sending…' : 'Send'}
              </button>
            </>
          )}
        </form>
      </dialog>
    </>
  )
}

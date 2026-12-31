'use client'

import { useState } from 'react'
import Link from 'next/link'
import { countAction } from '@/lib/analytics'
import { countStoryAction } from '@/lib/stories/countStory'
import { useSavedStories } from '@/lib/stories/useSavedStories'
import styles from './Saved.module.css'

interface SaveButtonProps {
  storyId: string
  title: string
  /** Off on the Saved page itself */
  showLink?: boolean
}

export default function SaveButton({ storyId, title, showLink = true }: SaveButtonProps) {
  const { ids, setSaved } = useSavedStories()
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const isSaved = ids.includes(storyId)

  const handleClick = async () => {
    setIsBusy(true)
    setError('')
    try {
      await setSaved(storyId, !isSaved)
      if (!isSaved) {
        countAction('Story saved')
        void countStoryAction(storyId, 'save')
      }
    } catch {
      setError("That didn't save. Check your connection and try again.")
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <div className={styles.save}>
      <button
        type="button"
        className={styles.button}
        aria-pressed={isSaved}
        aria-label={`Save ${title}`}
        disabled={isBusy}
        onClick={handleClick}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3.5 1.75h9v12.5L8 10.75l-4.5 3.5z" />
        </svg>
        {isSaved ? 'Saved' : 'Save'}
      </button>
      {isSaved && showLink && <Link href="/saved">See saved stories</Link>}
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </div>
  )
}

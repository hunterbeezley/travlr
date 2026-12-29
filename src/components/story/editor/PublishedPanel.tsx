'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { countMissingAlt, type StoryDraft } from '@/lib/stories/draft'
import { getStoryPath } from '@/lib/stories/links'
import RouteLine from '../RouteLine'
import ShareButton from '../share/ShareButton'
import styles from './Editor.module.css'

interface PublishedPanelProps {
  draft: StoryDraft
  onKeepEditing: () => void
  /** Opens the editor at the first photo that needs a description */
  onFixAlt: () => void
}

/** The moment a story goes live: celebrate it, then get it in front of people */
export default function PublishedPanel({ draft, onKeepEditing, onFixAlt }: PublishedPanelProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const path = draft.username ? getStoryPath(draft.username, draft.slug) : null
  const missingAlt = countMissingAlt(draft)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    headingRef.current?.focus()
  }, [])

  return (
    <main className={styles.published}>
      <h1 ref={headingRef} tabIndex={-1}>{draft.title} is live</h1>
      <RouteLine count={draft.chapters.length} label={`in ${draft.city}`} />
      <p className={styles.lede}>
        Anyone with the link can read it now. Share it while it&apos;s fresh: a picture for Instagram, or
        the link for a group chat.
      </p>
      {path && (
        <div className={styles.publishedActions}>
          <ShareButton title={draft.title} path={path} />
          <Link className={styles.button} href={path}>Read it as a visitor</Link>
        </div>
      )}
      {missingAlt > 0 && (
        <div className={styles.nudge}>
          <p>
            {missingAlt === 1 ? '1 photo has' : `${missingAlt} photos have`} no description yet. A sentence
            each helps people who use screen readers enjoy it too.
          </p>
          <button type="button" className={styles.textButton} onClick={onFixAlt}>Add descriptions</button>
        </div>
      )}
      <div className={styles.publishedFoot}>
        <button type="button" className={styles.textButton} onClick={onKeepEditing}>Keep editing</button>
        <Link href="/write">Your stories</Link>
      </div>
    </main>
  )
}

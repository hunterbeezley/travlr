'use client'

import { useEffect, useRef } from 'react'
import { useAuth } from '@/hooks/useAuth'
import type { StoryDraft } from '@/lib/stories/draft'
import { getAvatarUrl } from '@/lib/stories/images'
import { draftToStory } from '@/lib/stories/preview'
import StoryChapter from '../StoryChapter'
import StoryCover from '../StoryCover'
import storyStyles from '../Story.module.css'
import styles from './Editor.module.css'

interface StoryPreviewProps {
  draft: StoryDraft
  /** Shown when the story isn't live yet: publishing happens from here */
  onPublish?: () => void
  isBusy: boolean
  error: string
  onBack: () => void
}

/** The story as readers will see it, before anyone can */
export default function StoryPreview({ draft, onPublish, isBusy, error, onBack }: StoryPreviewProps) {
  const { profile } = useAuth()
  const headingRef = useRef<HTMLParagraphElement>(null)
  const name = profile?.full_name || profile?.username || 'You'
  const story = draftToStory(draft, {
    id: null,
    username: profile?.username ?? '',
    name,
    bio: profile?.bio ?? null,
    avatarUrl: getAvatarUrl(profile?.profile_image ?? null),
  })

  useEffect(() => {
    window.scrollTo({ top: 0 })
    headingRef.current?.focus()
  }, [])

  return (
    <div className={styles.preview}>
      <div className={styles.previewBar} role="region" aria-label="Preview">
        <p ref={headingRef} tabIndex={-1}>
          <strong>Preview.</strong> This is how readers will see it. The map appears once it&apos;s live.
        </p>
        <div className={styles.previewActions}>
          <button type="button" className={styles.button} onClick={onBack}>Back to editing</button>
          {onPublish && (
            <button type="button" className={styles.primary} disabled={isBusy} onClick={onPublish}>
              {isBusy ? 'Publishing…' : 'Publish'}
            </button>
          )}
        </div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </div>
      <main>
        <StoryCover story={story} isPreview />
        {story.chapters.length > 0 && (
          <div className={storyStyles.bodyPlain}>
            {story.chapters.map((chapter, index) => (
              <StoryChapter key={chapter.id} chapter={chapter} number={index + 1} city={story.city} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

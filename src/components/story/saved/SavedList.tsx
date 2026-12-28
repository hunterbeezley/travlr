'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import type { CityStory } from '@/lib/stories/search'
import { useSavedStories } from '@/lib/stories/useSavedStories'
import cityStyles from '../city/City.module.css'
import StoryTile from '../city/StoryTile'
import SaveButton from './SaveButton'
import styles from './Saved.module.css'

export default function SavedList() {
  const { status, ids, isSignedIn } = useSavedStories()
  const [stories, setStories] = useState<CityStory[] | null>(null)
  const [hasError, setHasError] = useState(false)

  // Loaded once: a story that's just been removed stays, so it can be put back
  const isReady = status === 'ready'
  useEffect(() => {
    if (!isReady) return
    let isCurrent = true
    import('@/lib/stories/savedApi')
      .then(api => api.loadStories(ids))
      .then(found => {
        if (isCurrent) setStories(current => current ?? found)
      })
      .catch(() => {
        if (isCurrent) setHasError(true)
      })
    return () => {
      isCurrent = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, [isReady])

  if (hasError || status === 'failed') {
    return <p role="alert">Your saved stories didn&apos;t load. Check your connection and refresh.</p>
  }
  if (!stories) return <p>Loading your saved stories…</p>
  if (stories.length === 0) {
    return (
      <div className={cityStyles.empty}>
        <h2>Nothing saved yet</h2>
        <p>Tap Save on any story to find it here later.</p>
        <Link className={cityStyles.button} href={`/city/${LAUNCH_CITY.slug}`}>
          Browse {LAUNCH_CITY.name} stories
        </Link>
      </div>
    )
  }

  return (
    <>
      {!isSignedIn && (
        <p className={styles.notice}>
          These are saved in this browser only.{' '}
          <a href="/login?next=/saved">Sign in</a> to keep them on all your devices.
        </p>
      )}
      <ul className={`${cityStyles.grid} ${styles.list}`}>
        {stories.map(story => (
          <li key={story.id}>
            <StoryTile story={story} isLead={false} />
            <SaveButton storyId={story.id} title={story.title} showLink={false} />
          </li>
        ))}
      </ul>
    </>
  )
}

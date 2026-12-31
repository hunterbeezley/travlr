'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { loadFollowedStories } from '@/lib/stories/followedApi'
import type { CityStory } from '@/lib/stories/search'
import StoryTile from './StoryTile'
import styles from './City.module.css'

const MAX_SHOWN = 3

/**
 * Shown only once there's something in it. If it doesn't load, the same
 * stories are still in the full list below, so there's no error to show.
 */
export default function FollowedStories() {
  const { user } = useAuth()
  const userId = user?.id
  const [loaded, setLoaded] = useState<{ userId: string; stories: CityStory[] } | null>(null)

  useEffect(() => {
    if (!userId) return
    let isCurrent = true
    loadFollowedStories(userId, MAX_SHOWN)
      .then(stories => {
        if (isCurrent) setLoaded({ userId, stories })
      })
      .catch(() => {})
    return () => {
      isCurrent = false
    }
  }, [userId])

  // Signing out hides the last person's section straight away
  if (!loaded || loaded.userId !== userId || loaded.stories.length === 0) return null

  return (
    <>
      <section className={styles.followed} aria-labelledby="followed-heading">
        <h2 id="followed-heading" className={styles.sectionHeading}>From people you follow</h2>
        <div className={styles.grid}>
          {loaded.stories.map(story => <StoryTile key={story.id} story={story} isLead={false} />)}
        </div>
      </section>
      <h2 className={styles.sectionHeading}>All stories</h2>
    </>
  )
}

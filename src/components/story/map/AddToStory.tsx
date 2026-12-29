'use client'

import { useState } from 'react'
import Link from 'next/link'
import { LIMITS } from '@/lib/stories/draft'
import { createStory } from '@/lib/stories/editorApi'
import { addPlaceToStory } from '@/lib/stories/mapApi'
import type { MapStory } from '@/lib/stories/mapPlaces'
import type { GooglePlace } from '@/lib/stories/usePlaceSearch'
import styles from './StoriesMap.module.css'

interface AddToStoryProps {
  place: GooglePlace
  userId: string | null
  myStories: MapStory[]
  onAdded: () => Promise<void>
}

export default function AddToStory({ place, userId, myStories, onAdded }: AddToStoryProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [title, setTitle] = useState('')
  const [added, setAdded] = useState<{ id: string; title: string } | null>(null)
  // Kept so trying again after a failure doesn't start a second story
  const [started, setStarted] = useState<{ id: string; title: string } | null>(null)
  const [error, setError] = useState('')

  if (!userId) {
    return <Link className={styles.primary} href="/login?next=%2Fmap">Sign in to add to a story</Link>
  }

  if (added) {
    return (
      <p role="status" className={styles.added}>
        Added to {added.title}. <a href={`/write/${added.id}`}>Write about it</a>
      </p>
    )
  }

  const save = async (getStory: () => Promise<{ id: string; title: string }>) => {
    setIsSaving(true)
    setError('')
    try {
      const story = await getStory()
      await addPlaceToStory(story.id, place)
      setAdded(story)
      await onAdded()
    } catch {
      setError("That didn't save. Check your connection and try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault()
    const newTitle = title.trim()
    if (!newTitle) return
    save(async () => {
      if (started?.title === newTitle) return started
      const story = { id: await createStory(userId, newTitle), title: newTitle }
      setStarted(story)
      return story
    })
  }

  if (!isOpen) {
    return (
      <button type="button" className={styles.primary} onClick={() => setIsOpen(true)}>
        Add to a story
      </button>
    )
  }

  return (
    <div className={styles.add}>
      {myStories.length > 0 && (
        <ul>
          {myStories.map(story => {
            const isIncluded = story.places.some(item => item.googlePlaceId === place.id)
            return (
              <li key={story.id}>
                <button
                  type="button"
                  disabled={isSaving || isIncluded}
                  onClick={() => save(async () => story)}
                >
                  <strong>{story.title}</strong>
                  <span>
                    {isIncluded
                      ? 'Already in this story'
                      : story.isPublished ? 'Published, so it shows right away' : 'Draft'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form onSubmit={handleCreate}>
        <input
          aria-label="New story title"
          placeholder="New story title"
          value={title}
          maxLength={LIMITS.title}
          onChange={event => setTitle(event.target.value)}
        />
        <button className={styles.primary} disabled={isSaving || !title.trim()}>
          {isSaving ? 'Adding…' : 'Start'}
        </button>
      </form>
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  )
}

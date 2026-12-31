'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { LIMITS } from '@/lib/stories/draft'
import { createStory, listStories, type StorySummary } from '@/lib/stories/editorApi'
import StoryNav from '../StoryNav'
import StoryCounts from './StoryCounts'
import SignInPrompt from './SignInPrompt'
import UsernameStep from './UsernameStep'
import styles from './Editor.module.css'

export default function StoryList() {
  const router = useRouter()
  const { user, profile, loading, refreshProfile } = useAuth()
  const userId = user?.id
  const [stories, setStories] = useState<StorySummary[] | null>(null)
  const [title, setTitle] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) return
    listStories(userId)
      .then(setStories)
      .catch(() => setError("Your stories didn't load. Check your connection and refresh."))
  }, [userId])

  if (loading) return <><StoryNav /><main className={styles.page}><p>Loading…</p></main></>
  if (!userId) return <><StoryNav /><SignInPrompt /></>

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    setIsCreating(true)
    setError('')
    try {
      router.push(`/write/${await createStory(userId, title)}`)
    } catch {
      setError("That didn't save. Check your connection and try again.")
      setIsCreating(false)
    }
  }

  return (
    <>
      <StoryNav />
      <main className={styles.page}>
        <h1>Your stories</h1>
        {profile && !profile.username ? (
          <UsernameStep
            userId={userId}
            heading="First, pick a username"
            onDone={() => void refreshProfile()}
          />
        ) : (
          <form className={`${styles.card} ${styles.start}`} onSubmit={handleCreate}>
            <label className={styles.field}>
              <span>What&apos;s your next story about?</span>
              <input
                value={title}
                onChange={event => setTitle(event.target.value)}
                maxLength={LIMITS.title}
                placeholder="Top five hot dogs in Portland"
              />
            </label>
            <button className={styles.primary} disabled={isCreating || !title.trim()}>
              {isCreating ? 'Starting…' : 'Start writing'}
            </button>
          </form>
        )}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {!stories && !error && <p>Loading your stories…</p>}
        {stories && stories.length > 0 && (
          <ul className={styles.list}>
            {stories.map(story => (
              <li key={story.id}>
                <Link href={`/write/${story.id}`}>
                  <strong>{story.title}</strong>
                  <span className={styles.hint}>{story.isPublished ? 'Published' : 'Draft'}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {stories && <StoryCounts stories={stories} />}
      </main>
    </>
  )
}

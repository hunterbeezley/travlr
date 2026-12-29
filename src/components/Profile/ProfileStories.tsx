'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { logger } from '@/lib/logger'
import { getCreatorPath, getStoryPath } from '@/lib/stories/links'
import { supabase } from '@/lib/supabase'

interface ProfileStory {
  id: string
  slug: string
  title: string
  status: 'draft' | 'published'
  chapters: { count: number }[]
}

interface ProfileStoriesProps {
  userId: string
  username: string | null
  /** The author sees drafts and edit links */
  isOwner?: boolean
}

export default function ProfileStories({ userId, username, isOwner = false }: ProfileStoriesProps) {
  const [stories, setStories] = useState<ProfileStory[] | null>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isCurrent = true
    const load = async () => {
      let query = supabase
        .from('stories')
        .select('id, slug, title, status, chapters:story_chapters(count)')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
      if (!isOwner) query = query.eq('status', 'published')
      const { data, error } = await query.overrideTypes<ProfileStory[], { merge: false }>()
      if (!isCurrent) return
      if (error) {
        logger.error('Failed to load profile stories:', error.message)
        setHasError(true)
      } else {
        setStories(data)
      }
    }
    load()
    return () => {
      isCurrent = false
    }
  }, [userId, isOwner])

  return (
    <section>
      <div className="profile-stories-header">
        <h2>Stories</h2>
        {isOwner && (
          <div className="profile-stories-links">
            <Link href="/saved">Saved stories</Link>
            <Link href="/write" className="btn btn-primary btn-small">Write a story</Link>
          </div>
        )}
      </div>
      {isOwner && username && (
        <p className="text-muted">
          Share <a href={getCreatorPath(username)}>your public page</a> to show all your published stories.
        </p>
      )}
      {hasError && <p role="alert">Stories didn&apos;t load. Refresh to try again.</p>}
      {!stories && !hasError && <p className="text-muted">Loading stories…</p>}
      {stories?.length === 0 && (
        <p className="text-muted">
          {isOwner ? 'Your stories will show up here.' : 'No stories yet.'}
        </p>
      )}
      <ul className="profile-stories">
        {stories?.map(({ id, slug, title, status, chapters }) => {
          const count = chapters[0]?.count ?? 0
          const isPublished = status === 'published'
          return (
            <li key={id}>
              <a href={isPublished && username ? getStoryPath(username, slug) : `/write/${id}`}>
                <strong>{title}</strong>
                <span className="text-muted">
                  {isPublished ? '' : 'Draft, '}{count} {count === 1 ? 'place' : 'places'}
                </span>
              </a>
              {isOwner && isPublished && <a href={`/write/${id}`}>Edit</a>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

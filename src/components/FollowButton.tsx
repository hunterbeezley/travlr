'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { countAction } from '@/lib/analytics'
import { DatabaseService } from '@/lib/database'
import { logger } from '@/lib/logger'
import styles from './FollowButton.module.css'

interface FollowButtonProps {
  userId: string
  /** Named in the button's label, so screen readers know who */
  name: string
  onFollowChange?: (isFollowing: boolean) => void
}

/**
 * Shared by the story pages and the main app. People who aren't signed in
 * still see it, as a way to sign in and come straight back.
 */
export default function FollowButton({ userId, name, onFollowChange }: FollowButtonProps) {
  const { user, loading: authLoading } = useAuth()
  const pathname = usePathname() ?? '/'
  const [isFollowing, setIsFollowing] = useState(false)
  const [isChecking, setIsChecking] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const viewerId = user?.id

  useEffect(() => {
    if (!viewerId || viewerId === userId) {
      setIsChecking(false)
      return
    }
    let isCurrent = true
    setIsChecking(true)
    DatabaseService.isFollowing(viewerId, userId).then(status => {
      if (!isCurrent) return
      setIsFollowing(status)
      setIsChecking(false)
    })
    return () => {
      isCurrent = false
    }
  }, [viewerId, userId])

  if (authLoading || viewerId === userId) return null

  if (!viewerId) {
    return (
      <a className={styles.follow} href={`/login?next=${encodeURIComponent(pathname)}`}>
        Follow
      </a>
    )
  }

  const handleClick = async () => {
    setIsBusy(true)
    setError('')
    try {
      const next = !isFollowing
      const ok = next ? await DatabaseService.followUser(userId) : await DatabaseService.unfollowUser(userId)
      if (!ok) throw new Error('Follow change was refused')
      setIsFollowing(next)
      if (next) countAction('Followed')
      onFollowChange?.(next)
    } catch (caught) {
      logger.error('Error changing follow:', caught)
      setError("That didn't go through. Try again.")
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className={styles.follow}
        aria-pressed={isFollowing}
        aria-label={`Follow ${name}`}
        disabled={isChecking || isBusy}
        onClick={handleClick}
      >
        {isFollowing ? 'Following' : 'Follow'}
      </button>
      {error && <span role="alert" className={styles.error}>{error}</span>}
    </span>
  )
}

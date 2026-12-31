'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { getCreatorPath } from '@/lib/stories/links'
import SignInPrompt from '@/components/story/editor/SignInPrompt'
import UsernameStep from '@/components/story/editor/UsernameStep'
import styles from '@/components/story/editor/Editor.module.css'

/**
 * "You" is your own writer page. This sends you there, or first asks for the
 * username the page lives at.
 */
export default function YouRedirect() {
  const router = useRouter()
  const { user, profile, loading, refreshProfile } = useAuth()
  const [isRetrying, setIsRetrying] = useState(false)
  const username = profile?.username

  useEffect(() => {
    if (username) router.replace(getCreatorPath(username))
  }, [username, router])

  if (!loading && !user) {
    return <SignInPrompt next="/you" heading="Sign in to see your page" />
  }

  if (user && profile && !username) {
    return (
      <main className={styles.page}>
        <h1>Your page</h1>
        <p>Readers find your stories, and follow you, at an address with your username.</p>
        <UsernameStep
          userId={user.id}
          heading="Pick a username"
          onDone={chosen => router.replace(getCreatorPath(chosen))}
        />
      </main>
    )
  }

  // Signed in, but the profile didn't load
  if (!loading && user && !profile && !isRetrying) {
    const handleRetry = async () => {
      setIsRetrying(true)
      await refreshProfile()
      setIsRetrying(false)
    }
    return (
      <main className={styles.page}>
        <h1>Your page</h1>
        <p role="alert">Your page didn&apos;t load. Check your connection and try again.</p>
        <div className={styles.nudgeActions}>
          <button type="button" className={styles.primary} onClick={handleRetry}>Try again</button>
          <Link href="/write">Your stories</Link>
        </div>
      </main>
    )
  }

  return (
    <main className={styles.page} aria-busy="true">
      <p>Opening your page…</p>
    </main>
  )
}
